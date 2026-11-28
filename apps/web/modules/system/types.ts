export interface HealthData {
  status: string;
  qdrant_target?: string;
  embedding_model?: string;
  vector_dimension?: number;
  collections?: string[];
  reranker?: {
    model?: string | null;
    status?: string;
  };
  llm?: {
    provider?: string;
    model?: string;
    configured?: boolean;
  };
  error?: string;
}
