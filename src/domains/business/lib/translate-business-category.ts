import { isBusinessCategoryPreset } from "@/domains/business/business-categories";

/** Stable key for preset business categories. */
export function businessCategoryToI18nKey(category: string): string {
  return category
    .toLowerCase()
    .replace(/\s*&\s*/g, "_and_")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function getBusinessCategoryI18nKey(
  category: string,
): string | null {
  if (!isBusinessCategoryPreset(category)) return null;
  return businessCategoryToI18nKey(category);
}

/** Russian labels for preset {@link BUSINESS_CATEGORIES}. */
export const BUSINESS_CATEGORY_LABELS_RU: Record<string, string> = {
  general: "Общее",
  other: "Другое",
  beauty_and_salon: "Красота и салон",
  hair_salon: "Парикмахерская",
  barber: "Барбершоп",
  nails_and_manicure: "Ногти и маникюр",
  makeup_and_lashes: "Макияж и ресницы",
  spa_and_wellness: "СПА и велнес",
  massage_therapy: "Массаж",
  tattoo_and_piercing: "Тату и пирсинг",
  restaurant: "Ресторан",
  cafe_and_coffee: "Кафе и кофе",
  bakery_and_pastry: "Пекарня и кондитерская",
  bar_and_nightlife: "Бар и ночная жизнь",
  food_truck: "Фудтрак",
  catering: "Кейтеринг",
  grocery_and_market: "Продукты и рынок",
  medical_and_dental: "Медицина и стоматология",
  pharmacy: "Аптека",
  fitness_and_gym: "Фитнес и спортзал",
  yoga_and_pilates: "Йога и пилатес",
  nutrition_and_diet: "Питание и диетология",
  mental_health_and_therapy: "Психическое здоровье и терапия",
  veterinary_and_pets: "Ветеринария и питомцы",
  home_cleaning: "Уборка",
  plumbing: "Сантехника",
  electrical: "Электрика",
  hvac: "Отопление и кондиционирование",
  landscaping_and_lawn: "Ландшафт и газон",
  moving_and_storage: "Переезды и хранение",
  handyman: "Мастер на все руки",
  pest_control: "Дезинсекция",
  painting_and_decorating: "Покраска и отделка",
  roofing_and_construction: "Кровля и строительство",
  auto_repair: "Авторемонт",
  car_wash_and_detailing: "Автомойка и детейлинг",
  tire_and_oil_change: "Шины и замена масла",
  legal_services: "Юридические услуги",
  accounting_and_tax: "Бухучёт и налоги",
  business_consulting: "Бизнес-консалтинг",
  marketing_and_design: "Маркетинг и дизайн",
  photography_and_video: "Фото и видео",
  real_estate: "Недвижимость",
  insurance: "Страхование",
  translation_and_interpretation: "Перевод и устный перевод",
  fashion_and_apparel: "Мода и одежда",
  jewelry: "Ювелирные изделия",
  electronics: "Электроника",
  furniture_and_home: "Мебель и товары для дома",
  gifts_and_flowers: "Подарки и цветы",
  handmade_and_crafts: "Ручная работа и ремёсла",
  art_and_gallery: "Искусство и галерея",
  books_and_stationery: "Книги и канцтовары",
  pet_supplies: "Товары для животных",
  tutoring_and_education: "Репетиторство и образование",
  music_lessons: "Уроки музыки",
  dance_studio: "Танцевальная студия",
  childcare_and_kids_activities: "Детский уход и занятия",
  event_planning: "Организация мероприятий",
  dj_and_entertainment: "DJ и развлечения",
  wedding_services: "Свадебные услуги",
  it_and_computer_repair: "IT и ремонт компьютеров",
  web_and_software: "Веб и ПО",
  hotel_and_lodging: "Отель и проживание",
  travel_agency: "Турагентство",
};

export function translateBusinessCategoryForLocale(
  category: string,
  locale: string,
): string {
  const key = getBusinessCategoryI18nKey(category);
  if (!key) return category;
  if (locale.startsWith("ru")) {
    return BUSINESS_CATEGORY_LABELS_RU[key] ?? category;
  }
  return category;
}
