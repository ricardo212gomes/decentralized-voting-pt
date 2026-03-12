function parseDateParts(value: string): Date | null {
  const trimmed = value.trim();
  const datePart = trimmed.slice(0, 10);

  if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(datePart)) {
    const [day, month, year] = datePart.split(/[-/]/).map(Number);
    return new Date(year, month - 1, day);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [year, month, day] = datePart.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  return null;
}

export function normalizeBirthDate(value: string): string | null {
  const parsed = parseDateParts(value) ?? new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function isAdult(birthDate: Date | string): boolean {
  const resolved =
    typeof birthDate === 'string'
      ? parseDateParts(birthDate) ?? new Date(birthDate)
      : birthDate;

  if (!resolved || Number.isNaN(resolved.getTime())) {
    return false;
  }

  const today = new Date();

  let age = today.getFullYear() - resolved.getFullYear();
  const monthDiff = today.getMonth() - resolved.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < resolved.getDate())
  ) {
    age--;
  }

  return age >= 18;
}
