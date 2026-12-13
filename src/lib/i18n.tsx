import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ru" | "tr" | "en" | "tk";
export const LANGS: Lang[] = ["ru", "tr", "en", "tk"];
export const LANG_FLAGS: Record<Lang, string> = { ru: "🇷🇺", tr: "🇹🇷", en: "🇬🇧", tk: "🇹🇲" };

const dict = {
  binanceReceiver: { ru: "Получатель Binance ID", tr: "Alıcı Binance ID", en: "Receiving Binance ID", tk: "Alyjy Binance ID" },
  binanceAmount: { ru: "Сумма пополнения", tr: "Yüklenecek bakiye", en: "Balance to add", tk: "Dolduryljak balans" },
  binanceCreate: { ru: "Получить сумму USDT", tr: "USDT tutarı oluştur", en: "Get USDT amount", tk: "USDT mukdaryny al" },
  binanceExact: { ru: "Отправьте точную сумму", tr: "Gönderilecek tam tutar", en: "Send the exact amount", tk: "Takyk mukdary iberiň" },
  binanceInstructions: { ru: "Отправьте указанную сумму USDT на Binance ID. Не округляйте: дробная часть связывает платёж с вашим аккаунтом. Введите ID операции до окончания срока.", tr: "Belirtilen USDT tutarını Binance ID’ye gönder. Yuvarlama: küsurat ödemeyi hesabınla eşleştirir. Süre dolmadan işlem ID’sini gir.", en: "Send the shown USDT amount to the Binance ID. Do not round: the fractional amount links the payment to your account. Enter the transaction ID before expiry.", tk: "Görkezilen USDT mukdaryny Binance ID-e iberiň. Tegeleklemäň: bölek mukdar tölegi hasabyňyz bilen baglanyşdyrýar. Wagt gutarmanka amal ID-ni giriziň." },
  binanceTransaction: { ru: "ID операции Binance", tr: "Binance işlem ID’si", en: "Binance transaction ID", tk: "Binance amal ID-si" },
  binanceCheck: { ru: "Проверить платёж", tr: "Ödemeyi kontrol et", en: "Verify payment", tk: "Tölegi barla" },
  binanceUnavailable: { ru: "Binance пока недоступен. Используйте другой способ оплаты или напишите в поддержку.", tr: "Binance henüz hazır değil. Diğer ödeme yöntemini kullan veya desteğe yaz.", en: "Binance is not ready yet. Use the other payment method or contact support.", tk: "Binance entek taýýar däl. Başga töleg usulyny ulanyň ýa-da goldawa ýazyň." },
  binanceMismatch: { ru: "Платёж не найден или данные не совпадают. Проверьте ID, точную сумму USDT и получателя.", tr: "Ödeme bulunamadı veya bilgiler eşleşmiyor. İşlem ID’sini, tam USDT tutarını ve alıcıyı kontrol et.", en: "Payment not found or details do not match. Check the transaction ID, exact USDT amount and recipient.", tk: "Töleg tapylmady ýa-da maglumatlar gabat gelenok. Amal ID-ni, takyk USDT mukdaryny we alyjyny barlaň." },
  binanceExpired: { ru: "Срок платежа истёк. Напишите в поддержку, если уже отправили деньги.", tr: "Ödeme süresi doldu. Parayı gönderdiysen desteğe yaz.", en: "Payment expired. Contact support if you already sent funds.", tk: "Tölegiň wagty gutardy. Pul iberen bolsaňyz goldawa ýazyň." },
  binancePaid: { ru: "Платёж подтверждён, баланс пополнен", tr: "Ödeme doğrulandı, bakiye yüklendi", en: "Payment verified, balance credited", tk: "Töleg tassyklandy, balans dolduryldy" },

  heroTag: { ru: "Быстрый и приватный VPN", tr: "Hızlı ve gizli VPN", en: "Fast, private VPN", tk: "Çalt we gizlin VPN" },
  heroTitle: { ru: "Интернет без границ.", tr: "Sınırsız internet.", en: "Internet without borders.", tk: "Serhetsiz internet." },
  heroSub: { ru: "80 / 240 / 480 ГБ на весь срок подписки без ежемесячного сброса. Стабильные серверы и поддержка в Telegram. Оплата в рублях, манатах или криптовалюте.", tr: "Abonelik boyunca toplam 80 / 240 / 480 GB; aylık sıfırlama yok. Stabil sunucular ve Telegram desteği. Ruble, manat veya kripto ile ödeme.", en: "80 / 240 / 480 GB for the full subscription, with no monthly reset. Stable servers and Telegram support. Pay in rubles, manats or crypto.", tk: "Abunalygyň tutuş möhleti üçin 80 / 240 / 480 GB; aýlyk täzelenme ýok. Durnukly serwerler we Telegram goldawy. Rubl, manat ýa-da kripto bilen töleg." },
  plans: { ru: "Тарифы", tr: "Tarifeler", en: "Plans", tk: "Tarifler" },
  month: { ru: "мес.", tr: "ay", en: "mo", tk: "aý" },
  days: { ru: "дн.", tr: "gün", en: "days", tk: "gün" },
  trial: { ru: "Тест", tr: "Deneme", en: "Trial", tk: "Synag" },
  trialNote: { ru: "Один раз на аккаунт", tr: "Hesap başına bir kez", en: "Once per account", tk: "Hasaba bir gezek" },
  gbTotal: { ru: "ГБ всего", tr: "GB toplam", en: "GB total", tk: "GB jemi" },
  buy: { ru: "Купить", tr: "Satın al", en: "Buy", tk: "Satyn al" },
  getStarted: { ru: "Начать", tr: "Başla", en: "Get started", tk: "Başla" },
  login: { ru: "Войти", tr: "Giriş", en: "Log in", tk: "Giriş" },
  register: { ru: "Регистрация", tr: "Kayıt ol", en: "Sign up", tk: "Hasaba dur" },
  logout: { ru: "Выйти", tr: "Çıkış", en: "Log out", tk: "Çykyş" },
  username: { ru: "Имя пользователя", tr: "Kullanıcı adı", en: "Username", tk: "Ulanyjy ady" },
  password: { ru: "Пароль", tr: "Şifre", en: "Password", tk: "Açar sözi" },
  tgOptional: { ru: "Telegram (необязательно)", tr: "Telegram (opsiyonel)", en: "Telegram (optional)", tk: "Telegram (hökmany däl)" },
  noAccount: { ru: "Нет аккаунта?", tr: "Hesabın yok mu?", en: "No account?", tk: "Hasabyňyz ýokmy?" },
  haveAccount: { ru: "Уже есть аккаунт?", tr: "Hesabın var mı?", en: "Have an account?", tk: "Hasabyňyz barmy?" },
  badUsername: { ru: "3–20 символов: латиница, цифры, _", tr: "3–20 karakter: harf, rakam, _", en: "3–20 chars: letters, digits, _", tk: "3–20 belgi: harp, san, _" },
  badLogin: { ru: "Неверное имя или пароль", tr: "Kullanıcı adı veya şifre hatalı", en: "Wrong username or password", tk: "Ady ýa-da açar sözi nädogry" },
  taken: { ru: "Имя занято", tr: "Bu kullanıcı adı alınmış", en: "Username taken", tk: "Bu at eýýäm bar" },
  dashboard: { ru: "Кабинет", tr: "Panel", en: "Dashboard", tk: "Kabinet" },
  support: { ru: "Поддержка", tr: "Destek", en: "Support", tk: "Goldaw" },
  admin: { ru: "Админ", tr: "Admin", en: "Admin", tk: "Admin" },
  balance: { ru: "Баланс", tr: "Bakiye", en: "Balance", tk: "Balans" },
  topup: { ru: "Пополнить", tr: "Bakiye yükle", en: "Top up", tk: "Doldur" },
  amount: { ru: "Сумма", tr: "Tutar", en: "Amount", tk: "Mukdar" },
  topupHint: { ru: "После заявки администратор пришлёт реквизиты в чате поддержки и подтвердит оплату.", tr: "Talepten sonra yönetici destek sohbetinde ödeme bilgilerini gönderecek ve ödemeyi onaylayacak.", en: "After your request, the admin sends payment details in support chat and confirms the payment.", tk: "Haýyşdan soň administrator goldaw çatynda töleg maglumatlaryny iberer we tassyklar." },
  binanceSoon: { ru: "Binance — автоматически (скоро)", tr: "Binance — otomatik (yakında)", en: "Binance — automatic (soon)", tk: "Binance — awtomatik (ýakynda)" },
  sendRequest: { ru: "Отправить заявку", tr: "Talep gönder", en: "Send request", tk: "Haýyş iber" },
  mySubs: { ru: "Мои подписки", tr: "Aboneliklerim", en: "My subscriptions", tk: "Abunalyklarym" },
  noSubs: { ru: "Подписок пока нет", tr: "Henüz abonelik yok", en: "No subscriptions yet", tk: "Entek abunalyk ýok" },
  until: { ru: "до", tr: "bitiş", en: "until", tk: "çenli" },
  configPending: { ru: "Ключ скоро появится здесь", tr: "Anahtar yakında burada görünecek", en: "Your key will appear here soon", tk: "Açar ýakynda şu ýerde peýda bolar" },
  copy: { ru: "Копировать", tr: "Kopyala", en: "Copy", tk: "Göçür" },
  copied: { ru: "Скопировано", tr: "Kopyalandı", en: "Copied", tk: "Göçürildi" },
  myTopups: { ru: "Заявки на пополнение", tr: "Yükleme talepleri", en: "Top-up requests", tk: "Doldurma haýyşlary" },
  pending: { ru: "Ожидает", tr: "Bekliyor", en: "Pending", tk: "Garaşylýar" },
  approved: { ru: "Подтверждено", tr: "Onaylandı", en: "Approved", tk: "Tassyklandy" },
  rejected: { ru: "Отклонено", tr: "Reddedildi", en: "Rejected", tk: "Ret edildi" },
  payWith: { ru: "Оплатить", tr: "Öde", en: "Pay with", tk: "Töle" },
  bought: { ru: "Подписка оформлена", tr: "Abonelik alındı", en: "Subscription purchased", tk: "Abunalyk alyndy" },
  err_insufficient_balance: { ru: "Недостаточно средств", tr: "Yetersiz bakiye", en: "Insufficient balance", tk: "Balans ýeterlik däl" },
  err_trial_used: { ru: "Тест уже использован", tr: "Deneme zaten kullanıldı", en: "Trial already used", tk: "Synag eýýäm ulanyldy" },
  online: { ru: "в сети", tr: "çevrimiçi", en: "online", tk: "onlaýn" },
  lastSeen: { ru: "был(а)", tr: "son görülme", en: "last seen", tk: "soňky gezek" },
  typeMessage: { ru: "Сообщение…", tr: "Mesaj yaz…", en: "Message…", tk: "Hat…" },
  send: { ru: "Отправить", tr: "Gönder", en: "Send", tk: "Iber" },
  topupMsg: { ru: "Заявка на пополнение", tr: "Bakiye yükleme talebi", en: "Top-up request", tk: "Doldurma haýyşy" },
  saved: { ru: "Сохранено", tr: "Kaydedildi", en: "Saved", tk: "Ýatda saklandy" },
  feat1: { ru: "Без логов", tr: "Kayıt tutulmaz", en: "No logs", tk: "Log ýok" },
  feat2: { ru: "Высокая скорость", tr: "Yüksek hız", en: "High speed", tk: "Ýokary tizlik" },
  feat3: { ru: "Поддержка 24/7", tr: "7/24 destek", en: "24/7 support", tk: "24/7 goldaw" },
  guide: { ru: "Как подключить", tr: "Nasıl bağlanır", en: "How to connect", tk: "Nädip birikdirmeli" },
  guideSub: { ru: "Три шага — и вы в сети. Займёт меньше минуты.", tr: "Üç adım, bir dakikadan kısa sürer.", en: "Three steps, under a minute.", tk: "Üç ädim, bir minutdan az." },
  step1: { ru: "Купите тариф и скопируйте ссылку подписки в кабинете.", tr: "Tarife alın ve paneldeki abonelik linkini kopyalayın.", en: "Buy a plan and copy the subscription link from your dashboard.", tk: "Tarif satyn alyň we kabinetdäki abuna salgysyny göçüriň." },
  step2: { ru: "Установите приложение для вашего устройства (список ниже).", tr: "Cihazınıza uygun uygulamayı kurun (aşağıdaki liste).", en: "Install the app for your device (list below).", tk: "Enjamyňyz üçin programmany guruň (aşakdaky sanaw)." },
  step3: { ru: "В приложении нажмите «+» → «Импорт из буфера» и подключитесь.", tr: "Uygulamada «+» → «Panodan içe aktar» deyin ve bağlanın.", en: "In the app tap “+” → “Import from clipboard”, then connect.", tk: "Programmada «+» → «Buferden import» basyň we birikiň." },
  recommended: { ru: "Рекомендуем", tr: "Önerilen", en: "Recommended", tk: "Maslahat berilýär" },
  connected: { ru: "Подключено", tr: "Bağlandı", en: "Connected", tk: "Birikdi" },
  ping: { ru: "пинг", tr: "ping", en: "ping", tk: "ping" },
  traffic: { ru: "трафик", tr: "trafik", en: "traffic", tk: "trafik" },
  logs: { ru: "логи", tr: "kayıt", en: "logs", tk: "log" },
  countries: { ru: "Страны", tr: "Ülkeler", en: "Countries", tk: "Ýurtlar" },
  chooseCountry: { ru: "Выберите страну", tr: "Ülkenizi seçin", en: "Choose your country", tk: "Ýurdyňyzy saýlaň" },
  countryHint: { ru: "Тарифы и способ оплаты будут показаны для вашего региона.", tr: "Tarifeler ve ödeme yöntemi bölgenize göre gösterilecek.", en: "Plans and payment method will match your region.", tk: "Tarifler we töleg usuly sebitiňize görä görkeziler." },
  russia: { ru: "Россия", tr: "Rusya", en: "Russia", tk: "Russiýa" },
  turkmenistan: { ru: "Туркменистан", tr: "Türkmenistan", en: "Turkmenistan", tk: "Türkmenistan" },
  gift: { ru: "Подарок", tr: "Hediye", en: "Gift", tk: "Sowgat" },
} satisfies Record<string, Record<Lang, string>>;

export type Key = keyof typeof dict;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: "ru",
  setLang: () => {},
  t: (k) => dict[k].ru,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ru");
  useEffect(() => {
    const s = localStorage.getItem("lang");
    if (s && (LANGS as string[]).includes(s)) { setLangState(s as Lang); document.documentElement.lang = s; }
  }, []);
  const setLang = (l: Lang) => {
    localStorage.setItem("lang", l);
    document.documentElement.lang = l;
    setLangState(l);
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[k][lang] }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

export function errKey(e: unknown): Key | null {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "";
  if (m.includes("insufficient_balance")) return "err_insufficient_balance";
  if (m.includes("trial_used")) return "err_trial_used";
  return null;
}
