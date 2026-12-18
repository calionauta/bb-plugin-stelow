export type QualitySealInput = {
  status: string;
  failures?: string[] | null;
  label?: string | null;
} | null;

export function qualitySealPresentation(seal: QualitySealInput, path: string): {
  text: string;
  icon: string;
  tone: string;
  title?: string;
};
