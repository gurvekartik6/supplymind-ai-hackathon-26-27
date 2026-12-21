"""Tenant-scoped knowledge ingestion and retrieval. Documents remain untrusted data."""
import os,json,hashlib,re,urllib.request,math,unicodedata
from fastapi import Depends
from pydantic import Field
from sqlalchemy import select,text,func,delete,or_
from .db import *
from .main import app,P,db,org_context,guard,lock_org,owned,audit,output,error,Schema,MODELS
class DocumentInput(Schema):
    title:str=Field(min_length=1,max_length=200)
    content:str=Field(min_length=1,max_length=12000)
    embed:bool=False
class SearchInput(Schema):
    query:str=Field(min_length=1,max_length=1200)
    semantic:bool=False
    hybrid:bool=False
def embed(text_value):
    from .local_model import embedding
    try:return embedding(text_value)
    except RuntimeError:error(503,'Local embedding model unavailable')
@app.post(P+'/knowledge',status_code=201)
def ingest(data:DocumentInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','manager'});oid=ctx[1].org_id;lock_org(s,oid)
    source=unicodedata.normalize('NFC',data.content.strip())
    if not source: error(422,'Document is empty')
    digest=hashlib.sha256(source.encode()).hexdigest()
    existing=s.scalar(select(KnowledgeDocument).where(KnowledgeDocument.org_id==oid,KnowledgeDocument.content_hash==digest))
    if existing: return output(existing)
    chunks=[source[i:i+1600] for i in range(0,len(source),1400)]
    if data.embed and len(chunks)>4: error(422,'Embedding batch limited to four chunks; split the text or use lexical indexing')
    document=KnowledgeDocument(org_id=oid,title=data.title,content_hash=digest,created_by=ctx[0].id)
    s.add(document);s.flush()
    for i,chunk in enumerate(chunks):
        model,vector=embed(chunk) if data.embed else (None,None)
        s.add(KnowledgeChunk(org_id=oid,document_id=document.id,sequence=i,content=chunk,embedding=vector,embedding_model=model))
    audit(s,ctx,'knowledge.ingested',{'id':document.id,'chunks':len(chunks),'embedded':data.embed})
    return output(document)
def tokens(value):
    # Preserve combining vowel signs and diacritics in Indic and other scripts.
    words=[];word=[]
    for char in unicodedata.normalize('NFC',value.casefold()):
        if unicodedata.category(char)[0] in ('L','M','N'):
            word.append(char)
        elif word:
            words.append(''.join(word));word=[]
    if word:words.append(''.join(word))
    return set(words)

@app.post(P+'/knowledge/search')
def search(data:SearchInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    if data.hybrid:
        semantic=search(SearchInput(query=data.query,semantic=True),ctx,s)
        lexical=search(SearchInput(query=data.query),ctx,s)
        ranks={};records={}
        for source in (semantic['results'],lexical['results']):
            for i,row in enumerate(source):
                records[row['id']]=row;ranks[row['id']]=ranks.get(row['id'],0)+1/(60+i+1)
        return {'mode':'hybrid_reciprocal_rank','results':[dict(records[k],fusion_score=ranks[k]) for k in sorted(ranks,key=lambda k:(-ranks[k],k))[:8]],'untrusted_evidence':True,'candidate_scan_truncated':lexical.get('candidate_scan_truncated',False)}
    if data.semantic:
        if engine.dialect.name!='postgresql': error(503,'Semantic retrieval requires PostgreSQL')
        model,vector=embed(data.query)
        rows=s.execute(text("""SELECT c.id,c.document_id,c.sequence,c.content,d.title,
        CAST(CAST(c.embedding AS text) AS vector(768)) <=> CAST(:vector AS vector(768)) AS distance
        FROM knowledge_chunks c JOIN knowledge_documents d ON d.id=c.document_id AND d.org_id=c.org_id
        WHERE c.org_id=:oid AND c.embedding_model=:model AND json_typeof(c.embedding)='array'
        ORDER BY distance LIMIT 8"""),{'vector':json.dumps(vector),'oid':oid,'model':model}).mappings().all()
        return {'mode':'semantic_pgvector','results':[dict(x) for x in rows],'untrusted_evidence':True}
    terms=tokens(data.query)
    if not terms:return {'mode':'lexical','results':[],'untrusted_evidence':True,'candidate_scan_truncated':False}
    if len(terms)>64:error(422,'Search query exceeds 64 distinct words')
    stmt=select(KnowledgeChunk,KnowledgeDocument.title).join(KnowledgeDocument,(KnowledgeDocument.id==KnowledgeChunk.document_id)&(KnowledgeDocument.org_id==KnowledgeChunk.org_id)).where(KnowledgeChunk.org_id==oid,KnowledgeDocument.org_id==oid,or_(*[KnowledgeChunk.content.icontains(t,autoescape=True) for t in sorted(terms)])).order_by(KnowledgeChunk.id).limit(2001)
    records=s.execute(stmt).all()
    scored=[]
    for c,title in records[:2000]:
        score=len(terms & tokens(c.content))
        if score: scored.append({'id':c.id,'document_id':c.document_id,'sequence':c.sequence,'content':c.content,'title':title,'score':score})
    scored.sort(key=lambda x:(-x['score'],x['id']))
    return {'mode':'lexical','results':scored[:8],'untrusted_evidence':True,'candidate_scan_truncated':len(records)>2000}
MODELS.update({'knowledge_documents':KnowledgeDocument})

class PdfInput(Schema):
    title:str=Field(min_length=1,max_length=200)
    content_base64:str=Field(min_length=1,max_length=2800000)
    embed:bool=False
@app.post(P+'/knowledge/pdf',status_code=201)
def ingest_pdf(data:PdfInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    import io,base64,binascii
    from pypdf import PdfReader
    guard(ctx,{'admin','manager'})
    try:
        raw=base64.b64decode(data.content_base64,validate=True)
        if len(raw)>2*1024*1024 or not raw.startswith(b'%PDF-'):raise ValueError()
        reader=PdfReader(io.BytesIO(raw),strict=True)
        if reader.is_encrypted or len(reader.pages)>20:raise ValueError()
        sections=[];length=0
        for index,page in enumerate(reader.pages):
            if page.get_contents() is not None and len(page.get_contents().get_data())>2*1024*1024:raise ValueError()
            content=page.extract_text() or ''
            length+=len(content)
            if length>11000:raise ValueError()
            sections.append(f'[Page {index+1}]\n'+content)
        content='\n\n'.join(sections).strip()
        if not any(c.strip() and not c.startswith('[Page ') for c in content.splitlines()):raise ValueError()
    except Exception:error(422,'Unsupported PDF: use an unencrypted text PDF, at most 20 pages and 2 MB, with bounded extracted text')
    return ingest(DocumentInput(title=data.title,content=content,embed=data.embed),ctx,s)

class ReindexInput(Schema):
    offset:int=Field(default=0,ge=0,le=1000)

@app.get(P+'/knowledge/documents')
def document_register(ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    oid=ctx[1].org_id
    documents=s.scalars(select(KnowledgeDocument).where(KnowledgeDocument.org_id==oid).order_by(KnowledgeDocument.created_at.desc(),KnowledgeDocument.id).limit(200)).all()
    if not documents:return []
    doc_ids=[d.id for d in documents]
    stats={did:{'chunk_count':0,'indexed_chunks':0,'models':set()} for did in doc_ids}
    for did,emb_model,has_emb in s.execute(select(KnowledgeChunk.document_id,KnowledgeChunk.embedding_model,KnowledgeChunk.embedding.is_not(None)).where(KnowledgeChunk.org_id==oid,KnowledgeChunk.document_id.in_(doc_ids))):
        entry=stats[did]
        entry['chunk_count']+=1
        if emb_model is not None and has_emb:entry['indexed_chunks']+=1
        if emb_model:entry['models'].add(emb_model)
    return [{**output(d),'chunk_count':stats[d.id]['chunk_count'],'indexed_chunks':stats[d.id]['indexed_chunks'],'embedding_models':sorted(stats[d.id]['models'])} for d in documents]

@app.post(P+'/knowledge/documents/{document_id}/reindex')
def reindex(document_id:str,data:ReindexInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','manager'});oid=ctx[1].org_id;lock_org(s,oid);owned(s,KnowledgeDocument,document_id,oid)
    chunks=s.scalars(select(KnowledgeChunk).where(KnowledgeChunk.org_id==oid,KnowledgeChunk.document_id==document_id).order_by(KnowledgeChunk.sequence).offset(data.offset).limit(4)).all()
    if not chunks:error(422,'No chunks in this batch')
    # All updates are transactional; failure preserves the previous index.
    for chunk in chunks:
        model,vector=embed(chunk.content);chunk.embedding_model=model;chunk.embedding=vector
    count=s.scalar(select(func.count()).select_from(KnowledgeChunk).where(KnowledgeChunk.org_id==oid,KnowledgeChunk.document_id==document_id))
    next_offset=data.offset+len(chunks)
    audit(s,ctx,'knowledge.reindexed',{'id':document_id,'offset':data.offset,'count':len(chunks)})
    return {'indexed':len(chunks),'total_chunks':count,'next_offset':next_offset if next_offset<count else None}

class RemoveDocumentInput(Schema):
    confirm:bool=False
@app.post(P+'/knowledge/documents/{document_id}/remove')
def remove_document(document_id:str,data:RemoveDocumentInput,ctx=Depends(org_context,scope="function"),s=Depends(db,scope="function")):
    guard(ctx,{'admin','manager'});oid=ctx[1].org_id;lock_org(s,oid)
    if not data.confirm:error(422,'Explicit document removal confirmation required')
    document=owned(s,KnowledgeDocument,document_id,oid)
    s.execute(delete(KnowledgeChunk).where(KnowledgeChunk.org_id==oid,KnowledgeChunk.document_id==document_id))
    s.delete(document);audit(s,ctx,'knowledge.removed',{'id':document_id})
    return {'removed_from_index':True,'historical_workflow_evidence_retained':True}
