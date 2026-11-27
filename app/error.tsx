"use client";
export default function ErrorView({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <section className="panel">
      <h2>Unable to display this view</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Retry</button>
    </section>
  );
}
