
/**
 * يقوم بتنسيق رقم الهاتف المصري (11 رقم) إلى الشكل: 01x-xxxx-xxxx
 */
export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
};
