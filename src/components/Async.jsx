/** Renders a useAsync() result: spinner, error with retry, or children(data). */
export default function Async({ state, children }) {
  if (state.data !== undefined) return children(state.data);
  if (state.error) {
    return (
      <div className="notice notice--error row row--between" role="alert">
        <span>{state.error.message}</span>
        <button className="btn btn--line" onClick={state.reload}>Try again</button>
      </div>
    );
  }
  return <Loading />;
}

export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" /> Loading…
    </div>
  );
}
