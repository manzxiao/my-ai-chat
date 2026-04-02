/**
 * Shared Vertex AI model instances.
 * Extracted so both /api/chat and /api/workflow can reuse without duplicating credentials.
 */
import { createVertex } from "@ai-sdk/google-vertex";
import { createVertexAnthropic } from "@ai-sdk/google-vertex/anthropic";

function loadGoogleCredentials() {
  if (
    process.env.GOOGLE_CREDENTIALS_TYPE &&
    process.env.GOOGLE_CREDENTIALS_PROJECT_ID &&
    process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY_ID &&
    process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY &&
    process.env.GOOGLE_CREDENTIALS_CLIENT_EMAIL &&
    process.env.GOOGLE_CREDENTIALS_CLIENT_ID
  ) {
    let privateKey = process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY;
    if (privateKey.includes("\\n")) {
      privateKey = privateKey.replace(/\\n/g, "\n");
    }
    return {
      type: process.env.GOOGLE_CREDENTIALS_TYPE,
      project_id: process.env.GOOGLE_CREDENTIALS_PROJECT_ID,
      private_key_id: process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY_ID,
      private_key: privateKey,
      client_email: process.env.GOOGLE_CREDENTIALS_CLIENT_EMAIL,
      client_id: process.env.GOOGLE_CREDENTIALS_CLIENT_ID,
      universe_domain: process.env.GOOGLE_CREDENTIALS_UNIVERSE_DOMAIN || "googleapis.com",
    };
  }
  throw new Error(
    "Google credentials not found. Set GOOGLE_CREDENTIALS_* env vars.",
  );
}

const sharedConfig = (() => {
  const credentials = loadGoogleCredentials();
  const project = process.env.GOOGLE_VERTEX_PROJECT || credentials.project_id;
  const location = process.env.GOOGLE_VERTEX_LOCATION || "us-central1";
  return {
    project,
    location,
    googleAuthOptions: {
      credentials: {
        type: credentials.type || "service_account",
        project_id: credentials.project_id,
        private_key_id: credentials.private_key_id,
        private_key: credentials.private_key,
        client_email: credentials.client_email,
        client_id: credentials.client_id,
        universe_domain: credentials.universe_domain,
      },
    },
  };
})();

export const vertex = createVertex(sharedConfig);
export const vertexAnthropic = createVertexAnthropic(sharedConfig);
