const escapeText = (value: unknown): string =>
  String(value).replaceAll(
    /[&<>"]/gu,
    (character) => `&#${character.codePointAt(0)};`,
  );

/** Text that is HTML already. */
class Raw {
  readonly source: string;
  constructor(source: string) {
    this.source = source;
  }
}
export const raw = (source: string): Raw => new Raw(source);

/** Makes an element. Text is escaped, and `onclick=${listen}` listens. */
export const make = (
  parts: TemplateStringsArray,
  ...values: unknown[]
): HTMLElement => {
  const listeners: [type: string, listen: (event: never) => void][] = [];
  const source = parts.reduce((before, part, index) => {
    const value = values[index];
    if (index === values.length) return before + part;
    if (typeof value === "function") {
      const [attribute, type] = /\son(\w+)=$/u.exec(part)!;
      listeners.push([type!, value as never]);
      const mark = `data-listen-${listeners.length - 1}`;
      return `${before}${part.slice(0, -attribute.length)} ${mark}`;
    }
    const text = value instanceof Raw ? value.source : escapeText(value ?? "");
    return before + part + text;
  }, "");
  const template = document.createElement("template");
  template.innerHTML = source.trim();
  const element = template.content.firstElementChild as HTMLElement;
  for (const [index, [type, listen]] of listeners.entries()) {
    const mark = `[data-listen-${index}]`;
    const target = element.matches(mark)
      ? element
      : element.querySelector(mark);
    target!.addEventListener(type, listen as never);
  }
  return element;
};
