interface CharCounterProps {
  current: number;
  max: number;
}

export function CharCounter({ current, max }: CharCounterProps) {
  const near = current >= max * 0.9;
  const atLimit = current >= max;
  return (
    <span
      className={`text-xs tabular-nums ${
        atLimit ? 'text-red-600 font-semibold' : near ? 'text-orange-500' : 'text-gray-400'
      }`}
    >
      {current}/{max}
    </span>
  );
}
