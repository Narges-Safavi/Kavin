import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import { questions } from "@/lib/questions";
export default function FaqPage() {
  return (
    <Container className="content-page">
      <PageHeader
        title="قبل از اولین قرار کاری."
        description="چیزهایی که بهتر است درباره رزرو در کاوین بدانی."
      />
      <div className="faq-list">
        {questions.map(([question, answer], i) => (
          <details key={question} open={i === 0}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </Container>
  );
}
