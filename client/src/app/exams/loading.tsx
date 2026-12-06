export default function ExamsLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-56 rounded-3xl bg-pearl/80 border border-stone-200/60" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 rounded-2xl bg-white border border-stone-200 p-6 space-y-4">
            <div className="h-5 w-36 bg-stone-200 rounded-full" />
            <div className="h-7 w-3/4 bg-stone-200 rounded-lg" />
            <div className="h-4 w-1/2 bg-stone-100 rounded" />
            <div className="h-11 w-full bg-stone-200 rounded-xl mt-6" />
          </div>
        ))}
      </div>
    </div>
  );
}
