/** Shown while a list or view loads: the shape of the screen, with a slow shimmer. */
export default function LoadingScreen() {
  return (
    <div className="task-page list-page loading-page" aria-busy="true" aria-label="Loading">
      <div className="list-head">
        <div className="list-title">
          <span className="sk sk-badge" />
          <div className="list-title-text">
            <span className="sk sk-title" />
            <span className="sk sk-sub" />
          </div>
        </div>
      </div>
      <div className="sk sk-add" />
      <div className="sk-rows">
        {[72, 54, 64, 40].map((width, i) => (
          <div className="sk-row" key={i}>
            <span className="sk sk-check" />
            <span className="sk sk-line" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
