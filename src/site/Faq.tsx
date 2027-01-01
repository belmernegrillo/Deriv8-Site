import { faq } from './site'

/** The questions people ask about Play-E, each one opening in place. The answers are in the page for readers and search engines alike. */
export default function Faq({ className = '' }: { className?: string }) {
  return <div className={`faq ${className}`}>
    {faq.map(([question, answer], i) => <details key={question} open={i === 0} data-trace="">
      <summary><h3>{question}</h3><span aria-hidden="true" /></summary>
      <p>{answer}</p>
    </details>)}
  </div>
}
