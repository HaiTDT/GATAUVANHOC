export default function GlobalLoading() {
  return (
    <div className="space-y-8 animate-pulse py-4">
      <div className="h-56 md:h-72 rounded-3xl bg-pearl/70 border border-stone-200/60" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl bg-white border border-stone-200/70 p-4 space-y-3">
            <div className="aspect-[4/3] rounded-xl bg-stone-200/70" />
            <div className="h-4 w-24 bg-stone-200 rounded" />
            <div className="h-5 w-4/5 bg-stone-200 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
