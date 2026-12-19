export function accountInitial(name: string): string {
  return Array.from(name.trim())[0] || '人';
}
