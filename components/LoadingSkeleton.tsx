export function UploadSkeleton() {
  return (
    <div className="w-full aspect-[4/3] max-w-xl mx-auto rounded-2xl bg-pearl-200/60 animate-pulse flex flex-col items-center justify-center border-2 border-dashed border-pink-200/70 p-8 text-center">
      <div className="w-16 h-16 rounded-full bg-pink-200/80 mb-4 animate-bounce" />
      <div className="h-4 w-48 bg-pink-200/90 rounded-full mb-3" />
      <div className="h-3 w-32 bg-pink-100 rounded-full" />
    </div>
  );
}

export function CanvasSkeleton() {
  return (
    <div className="w-full aspect-square max-w-lg mx-auto rounded-2xl bg-pearl-200/70 animate-pulse flex flex-col items-center justify-center border border-pink-200 p-6 relative overflow-hidden">
      <div className="w-20 h-20 rounded-full bg-pink-300/40 mb-4 animate-pulse" />
      <div className="h-4 w-52 bg-pink-200/90 rounded-full mb-2" />
      <div className="h-3 w-36 bg-pink-100 rounded-full" />
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="glass-card p-6 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 bg-pink-200/70 rounded-full" />
        <div className="h-6 w-16 bg-pink-100 rounded-full" />
      </div>
      <div className="h-8 w-3/4 bg-pink-200/90 rounded-lg" />
      <div className="space-y-2">
        <div className="h-3 w-full bg-pink-100 rounded-full" />
        <div className="h-3 w-5/6 bg-pink-100 rounded-full" />
      </div>
      <div className="pt-4 flex gap-2">
        <div className="h-9 w-24 bg-pink-200/60 rounded-full" />
        <div className="h-9 w-24 bg-pink-200/60 rounded-full" />
      </div>
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <div className="flex items-center justify-between p-4 border-b border-pink-100 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-pink-200/60" />
        <div className="space-y-1">
          <div className="h-4 w-32 bg-pink-200/80 rounded" />
          <div className="h-3 w-20 bg-pink-100 rounded" />
        </div>
      </div>
      <div className="h-6 w-16 bg-pink-200/70 rounded-full" />
    </div>
  );
}

export function CameraSkeleton() {
  return <UploadSkeleton />;
}
