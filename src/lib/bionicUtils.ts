export function applyBionic(text: string): string {
  if (!text) return '';
  
  return text.split(' ').map(word => {
    if (word.length <= 1) return word;
    
    // For short words (2-3 chars), bold 1 char
    // For medium (4-6 chars), bold 2-3 chars
    // For long (7+ chars), bold 3-4 chars
    const boldLength = Math.max(1, Math.floor(word.length * 0.4) || 1);
    const start = word.substring(0, boldLength);
    const rest = word.substring(boldLength);
    
    return `<b class="font-bold opacity-100">${start}</b><span class="opacity-70">${rest}</span>`;
  }).join(' ');
}
