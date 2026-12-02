interface AvatarProps {
  initials: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'indigo' | 'sky' | 'slate';
}

const sizeMap = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-12 w-12 text-base',
};

const toneMap = {
  indigo: 'bg-indigo-700 text-white',
  sky: 'bg-sky-700 text-white',
  slate: 'bg-slate-900 text-white',
};

export function Avatar({ initials, size = 'md', tone = 'indigo' }: AvatarProps) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ${sizeMap[size]} ${toneMap[tone]}`}
    >
      {initials.slice(0, 2).toUpperCase()}
    </div>
  );
}
