import { AssessmentPage } from "@/components/AssessmentPage";
import { getQuestions } from "@/lib/questions";

export default async function Home() {
  const questions = await getQuestions();
  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-zinc-950">
      <AssessmentPage questions={questions} />
    </div>
  );
}