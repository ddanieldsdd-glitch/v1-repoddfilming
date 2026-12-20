/** Pantalla del admin: título y acciones siempre a la vista, y debajo el contenido. */
export const AdminSection = ({ title, description, actions, tabs, testId, children }) => (
  <section data-testid={testId}>
    <div className="sticky top-14 z-20 -mx-5 mb-7 border-b border-white/10 bg-black/95 px-5 pt-4 backdrop-blur md:-mx-10 md:px-10 lg:top-0 lg:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-4">
        <h1 className="min-w-0 text-xl tracking-tight text-white md:text-2xl">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {tabs}
    </div>
    {description && <p className="-mt-2 mb-6 max-w-2xl text-[13px] leading-relaxed text-neutral-400">{description}</p>}
    {children}
  </section>
);

/** Pestañas de una pantalla larga. `alert` marca las que tienen algo por corregir. */
export const AdminTabs = ({ tabs, active, onChange }) => (
  <div role="tablist" className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none]" data-testid="admin-tabs">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={active === tab.id}
        onClick={() => onChange(tab.id)}
        className={`relative shrink-0 border-b-2 px-3 pb-3 pt-1 text-[14px] transition-colors ${
          active === tab.id ? "border-white text-white" : "border-transparent text-neutral-400 hover:text-white"
        }`}
      >
        {tab.label}
        {typeof tab.count === "number" && tab.count > 0 && <span className="ml-1.5 text-[12px] text-neutral-500">{tab.count}</span>}
        {tab.alert && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" aria-label="Hay algo por corregir" />}
      </button>
    ))}
  </div>
);

/** Apartados dentro de una pestaña. */
export const AdminSubTabs = ({ tabs, active, onChange, label }) => (
  <div role="tablist" aria-label={label} className="flex flex-wrap gap-2" data-testid="admin-subtabs">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={active === tab.id}
        onClick={() => onChange(tab.id)}
        className={`rounded-full border px-4 py-1.5 text-[13px] transition-colors ${
          active === tab.id ? "border-white bg-white text-black" : "border-white/20 text-neutral-300 hover:border-white/50"
        }`}
      >
        {tab.label}
        {tab.count > 0 && <span className="ml-1.5 opacity-60">{tab.count}</span>}
        {tab.alert && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" aria-label="Hay algo por corregir" />}
      </button>
    ))}
  </div>
);

/** Las pestañas ocultas siguen montadas: así no se corta una subida a medias. */
export const AdminTabPanel = ({ id, active, children }) => (
  <div role="tabpanel" hidden={active !== id} className="space-y-8">{children}</div>
);

export const AdminGroup = ({ title, hint, children }) => (
  <div>
    {title && <h2 className="mb-1 text-[15px] text-white">{title}</h2>}
    {hint && <p className="mb-4 max-w-2xl text-[13px] leading-relaxed text-neutral-400">{hint}</p>}
    <div className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${title && !hint ? "mt-4" : ""}`}>{children}</div>
  </div>
);
