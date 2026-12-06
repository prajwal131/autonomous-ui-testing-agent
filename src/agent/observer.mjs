/**
 * Build a semantic snapshot of the page: interactive elements with their
 * accessible role/name, the region heading they belong to, and the text of the
 * card/item that contains them. The agent reasons over this instead of CSS.
 */
export async function observe(page) {
  return page.evaluate(() => {
    const norm = (value) => (value || "").replace(/\s+/g, " ").trim();

    const isVisible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        style.opacity !== "0"
      );
    };

    const roleOf = (element) => {
      const explicit = element.getAttribute("role");
      if (explicit) return explicit;
      const tag = element.tagName.toLowerCase();
      if (tag === "button") return "button";
      if (tag === "a") return "link";
      if (tag === "select") return "combobox";
      if (tag === "textarea") return "textbox";
      if (tag === "input") {
        const type = (element.type || "text").toLowerCase();
        if (type === "checkbox") return "checkbox";
        if (type === "radio") return "radio";
        if (type === "submit" || type === "button" || type === "reset") return "button";
        return "textbox";
      }
      return tag;
    };

    const nameOf = (element) =>
      norm(element.getAttribute("aria-label")) ||
      norm(element.innerText) ||
      norm(element.value) ||
      norm(element.getAttribute("placeholder")) ||
      norm(element.getAttribute("title")) ||
      norm(element.getAttribute("name"));

    const regionLabel = (element) => {
      const labelledBy = element.getAttribute("aria-labelledby");
      if (labelledBy) {
        const label = document.getElementById(labelledBy);
        if (label && norm(label.textContent)) return norm(label.textContent);
      }
      const ariaLabel = norm(element.getAttribute("aria-label"));
      if (ariaLabel) return ariaLabel;
      const heading = element.querySelector("h1, h2, h3, h4, h5, h6");
      if (heading && norm(heading.textContent)) return norm(heading.textContent);
      return "";
    };

    const regionOf = (element) => {
      let node = element;
      let articleLabel = "";
      while (node && node !== document.body) {
        const tag = node.tagName;
        const label = regionLabel(node);
        if (tag === "ARTICLE" && !articleLabel) articleLabel = label;
        if (
          tag === "SECTION" ||
          tag === "ASIDE" ||
          tag === "FORM" ||
          node.getAttribute("role") === "region"
        ) {
          if (label) return label;
        }
        node = node.parentElement;
      }
      return articleLabel || "Page";
    };

    const contextOf = (element) => {
      let node = element.parentElement;
      let depth = 0;
      while (node && node !== document.body && depth < 5) {
        if (node.querySelector("h1, h2, h3, h4, h5, h6")) {
          const text = norm(node.innerText);
          if (text && text.length < 300) return text;
        }
        node = node.parentElement;
        depth += 1;
      }
      return "";
    };

    const interactiveSelector =
      'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="tab"], [role="menuitem"], [onclick]';

    const elements = [];
    let sequence = 0;
    const seen = new Set();

    for (const element of document.querySelectorAll(interactiveSelector)) {
      if (seen.has(element) || !isVisible(element)) continue;
      const name = nameOf(element);
      if (!name) continue;
      seen.add(element);

      const id = `agent-${++sequence}`;
      element.setAttribute("data-agent-id", id);

      elements.push({
        id,
        tag: element.tagName.toLowerCase(),
        role: roleOf(element),
        name: name.slice(0, 140),
        region: regionOf(element),
        context: contextOf(element).slice(0, 200),
        disabled: Boolean(element.disabled) || element.getAttribute("aria-disabled") === "true"
      });
    }

    const regions = {};
    for (const element of document.querySelectorAll('section, article, aside, main, form, [role="region"]')) {
      const label = regionLabel(element);
      if (label && !(label in regions)) regions[label] = norm(element.innerText);
    }
    regions.Page = norm(document.body.innerText);

    return {
      url: window.location.href,
      title: document.title,
      elements,
      regions,
      text: norm(document.body.innerText).slice(0, 8000)
    };
  });
}

export function summarizeObservation(observation, limit = 40) {
  return {
    url: observation.url,
    title: observation.title,
    regions: Object.keys(observation.regions),
    elements: observation.elements.slice(0, limit).map((element) => ({
      id: element.id,
      role: element.role,
      name: element.name,
      region: element.region,
      context: element.context.slice(0, 80),
      disabled: element.disabled
    }))
  };
}
