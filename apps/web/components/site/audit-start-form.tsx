/**
 * The small "business name" form on the landing page. A plain GET form, so it works without
 * JavaScript: it opens /audit with the name pre-filled.
 */
export function AuditStartForm({ id, tone = "light" }: { id: string; tone?: "light" | "onBlue" }) {
  return (
    <form
      action="/audit"
      method="get"
      aria-label="Run a free audit"
      className={`flex w-full max-w-[600px] flex-wrap gap-2.5 rounded-2xl bg-white p-2 ${
        tone === "light" ? "border border-[#C9CDC6]" : ""
      }`}
    >
      <label htmlFor={id} className="sr-only">
        Business name
      </label>
      <input
        id={id}
        name="name"
        type="text"
        required
        maxLength={120}
        placeholder="Your business name"
        className="min-w-0 flex-[1_1_240px] border-0 bg-transparent px-3 py-3.5 text-base text-ink outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        className={`flex cursor-pointer items-center gap-2 rounded-[10px] border-0 px-[22px] py-3.5 text-base font-semibold text-white ${
          tone === "light" ? "bg-action hover:bg-[#2233c4]" : "bg-ink hover:bg-[#262D38]"
        }`}
      >
        Run free audit
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}
