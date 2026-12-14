import { copy } from "../copy";
import { LICENSE_URL, REPO_URL } from "../repo";
import { BASE, useApp } from "../state";
import { Sponsor } from "./Sponsor";
import { For } from "solid-js";
import { lang, LANGS, setLang, t, type Lang } from "../i18n";
import { UPSTREAM_URL } from "../repo";

export function PanelFooter() {
  const app = useApp();
  return (
    <footer>
      <Sponsor />
      <button class="btn primary" type="button" onClick={() => app.setEmbedOpen(true)}>
        {t("embedMap")}
      </button>
      <button class="btn" type="button" onClick={(e) => void copy(`${BASE}?${app.link()}`, e.currentTarget)}>
        {t("copyLink")}
      </button>
      <select
        class="lang"
        name="lang"
        aria-label={t("language")}
        value={lang}
        onChange={(e) => setLang(e.currentTarget.value as Lang)}
      >
        <For each={Object.entries(LANGS)}>{([code, name]) => <option value={code}>{name}</option>}</For>
      </select>
      <a class="license" href={`${BASE}browse/`}>
        {t("browse")}
      </a>
      <a class="license" href={LICENSE_URL} target="_blank" rel="noopener">
        CC BY 4.0
      </a>
      <p class="credit">
        <a href={UPSTREAM_URL} target="_blank" rel="noopener">
          Open GTA 6 Map
        </a>{" "}
        (fbritoferreira), CC BY 4.0. {t("translationCredit")}:{" "}
        <a href={REPO_URL} target="_blank" rel="noopener">
          {REPO_URL.replace("https://github.com/", "")}
        </a>
      </p>
    </footer>
  );
}
