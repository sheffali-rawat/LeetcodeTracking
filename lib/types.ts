export type Problem = {
  id: string;
  title: string;
  url?: string;
  difficulty?: string;
  topics: string[];
  notes?: string;
};

export type QuizQuestion = {
  id: string;
  problem: Problem;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};
