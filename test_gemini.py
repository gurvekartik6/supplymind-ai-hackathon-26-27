import os
import pytest


@pytest.mark.integration
def test_gemini_connection():
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL")

    if not api_key or not model:
        pytest.skip("Gemini credentials or model are not configured.")

    # Import only when the integration test is actually running.
    from google import genai

    client = genai.Client(api_key=api_key)

    response = client.models.generate_content(
        model=model,
        contents=(
            "Explain in three short points how AI agents help "
            "with inventory, procurement, and logistics."
        ),
    )

    assert response.text