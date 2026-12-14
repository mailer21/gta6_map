import { createEffect, createSignal, Show } from "solid-js";
import { useApp } from "../state";
import { LIMITS } from "../marks";
import { t } from "../i18n";

/** Name and note for a new mark, or changes to one; deleting lives here too. */
export function MarkDialog() {
  const app = useApp();
  let dialog!: HTMLDialogElement;
  let title!: HTMLInputElement;
  let note!: HTMLTextAreaElement;
  const [full, setFull] = createSignal(false);

  const existing = () => {
    const e = app.markEdit();
    return e && "id" in e ? e : undefined;
  };

  createEffect(
    () => app.markEdit(),
    (edit) => {
      if (edit && !dialog.open) {
        title.value = "id" in edit ? edit.title : "";
        note.value = "id" in edit ? edit.note : "";
        setFull(!("id" in edit) && app.marksFull());
        dialog.showModal();
        title.focus();
      }
      if (!edit && dialog.open) dialog.close();
    },
  );

  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const name = title.value.trim();
    if (!name) return title.focus();
    if (!app.saveMark(name, note.value.trim())) setFull(true);
  };

  return (
    <dialog ref={dialog} aria-labelledby="mark-title" onClose={() => app.closeMark()}>
      <form onSubmit={onSubmit}>
        <h3 id="mark-title">{existing() ? t("editMark") : t("newMark")}</h3>
        <label class="field">
          {t("markTitle")}
          <input ref={title} name="title" required maxlength={LIMITS.title} autocomplete="off" />
        </label>
        <label class="field">
          {t("markNote")}
          <textarea ref={note} name="note" rows="4" maxlength={LIMITS.note} />
        </label>
        <Show when={full()}>
          <p role="alert">{t("marksFull", { max: LIMITS.marks })}</p>
        </Show>
        <div class="row">
          <button class="btn primary" type="submit" disabled={full()}>
            {t("save")}
          </button>
          <Show when={existing()}>
            {(m) => (
              <button class="btn danger" type="button" onClick={() => app.deleteMark(m().id)}>
                {t("deleteMark")}
              </button>
            )}
          </Show>
          <button class="btn" type="button" onClick={() => app.closeMark()}>
            {t("cancel")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
