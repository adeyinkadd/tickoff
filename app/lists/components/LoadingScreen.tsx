import { Logo } from "@/components/Logo";

/** Shown while a list or view loads: the logo breathes where the list badge will be, over the shape of the screen. */
export default function LoadingScreen() {
  return (
    <div className="task-page list-page loading-page" aria-busy="true" aria-label="Loading">
      <div className="list-head">
        <div className="list-title">
          <Logo mood="breathe" className="loading-logo" />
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
