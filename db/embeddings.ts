import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';

const MODEL_NAME = 'Xenova/all-MiniLM-L6-v2';

let extractor: FeatureExtractionPipeline | null = null;

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractor) {
    console.log(`Loading embedding model: ${MODEL_NAME} ...`);
    extractor = await (pipeline as Function)('feature-extraction', MODEL_NAME) as FeatureExtractionPipeline;
    console.log('Model loaded.');
  }
  return extractor;
}

export async function embed(texts: string[]): Promise<number[][]> {
  const ext = await getExtractor();
  const output = await ext(texts, { pooling: 'mean', normalize: true });
  return output.tolist() as number[][];
}

export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embed([text]);
  return vector;
}

export function toSql(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
