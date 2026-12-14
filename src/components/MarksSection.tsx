import { createSignal, For, Show } from "solid-js";
import { useApp } from "../state";
import { exportMarks } from "../marks";
import { copy } from "../copy";
import { t } from "../i18n";
import { ChevronIcon } from "./icons";

/** The player's marks as a list (a way to reach them without the map), plus copy and paste between devices. */
export function MarksSection() {
  const app = useApp();
  const [importing, setImporting] = createSignal(false);
  const [message, setMessage] = createSignal("");
  let paste!: HTMLTextAreaElement;

  const onImport = () => {
    const r = app.importMarks(paste.value);
    if (!r) setMessage(t("importError"));
    else {
      setMessage(t("importDone", { added: r.added, updated: r.updated, skipped: r.skipped }));
      paste.value = "";
      setImporting(false);
    }
  };

  return (
    <details class="group marks">
      <summary class="group-head">
        <h2>
          {t("myMarks")} <span class="count">({app.marks().length})</span>
        </h2>
        <ChevronIcon />
      </summary>
      <Show when={app.marks().length} fallback={<p class="hint">{t("noMarks")}</p>}>
        <ul aria-label={t("myMarks")}>
          <For each={app.marks()}>
            {(m) => (
              <li>
                <button type="button" onClick={() => app.focusMark(m.id)}>
                  <span class="result-pin" aria-hidden="true" />
                  <span>
                    {m.title}
                    <Show when={m.note}>
                      <small>{m.note}</small>
                    </Show>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div class="row marks-io">
        <Show when={app.marks().length}>
          <button class="btn" type="button" onClick={(e) => void copy(exportMarks(app.marks()), e.currentTarget)}>
            {t("exportMarks")}
          </button>
        </Show>
        <button
          class="btn"
          type="button"
          aria-expanded={importing() ? "true" : "false"}
          onClick={() => setImporting((v) => !v)}
        >
          {t("importMarks")}
        </button>
      </div>
      <Show when={importing()}>
        <label class="field">
          {t("importHint")}
          <textarea ref={paste} name="marks" rows="3" />
        </label>
        <button class="btn primary" type="button" onClick={onImport}>
          {t("importMarks")}
        </button>
      </Show>
      <Show when={message()}>
        <p class="hint" role="status">
          {message()}
        </p>
      </Show>
    </details>
  );
}
