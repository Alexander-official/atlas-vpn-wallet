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

  heroTag: { ru: "VPN, подписки и игровая валюта", tr: "VPN, abonelikler ve oyun parası", en: "VPN, subscriptions and game currency", tk: "VPN, abunalar we oýun puly" },
  heroTitle: { ru: "Цифровые товары без границ.", tr: "Dijital ürünler, tek adreste.", en: "Digital goods without borders.", tk: "Sanly harytlar bir ýerde." },
  heroSub: { ru: "Быстрый VPN, подписки на сервисы, игровая валюта и обмен валют. Оплата в рублях, TMT или криптовалюте, поддержка в Telegram.", tr: "Hızlı VPN, servis abonelikleri, oyun parası ve döviz. Ruble, TMT veya kripto ile ödeme; Telegram desteği.", en: "Fast VPN, service subscriptions, game currency and currency exchange. Pay in rubles, TMT or crypto, with Telegram support.", tk: "Çalt VPN, hyzmat abunalary, oýun puly we walýuta alyş-çalşy. Rubl, TMT ýa-da kripto bilen töleg; Telegram goldawy." },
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
  backToDashboard: { ru: "Назад в кабинет", tr: "Panele geri dön", en: "Back to dashboard", tk: "Kabinete yza dolan" },
  support: { ru: "Поддержка", tr: "Destek", en: "Support", tk: "Goldaw" },
  writeAdmin: { ru: "Написать администратору", tr: "Yöneticiye yaz", en: "Message admin", tk: "Administratora ýaz" },
  productMenu: { ru: "Меню товаров", tr: "Ürün menüsü", en: "Product menu", tk: "Haryt menýusy" },
  productMenuLoading: { ru: "Загрузка товаров…", tr: "Ürünler yükleniyor…", en: "Loading products…", tk: "Harytlar ýüklenýär…" },
  productMenuHint: { ru: "Выберите товар — откроется его страница.", tr: "Ürüne dokun, doğrudan sayfasına geç.", en: "Choose a product to open its page.", tk: "Harydy saýlaň, onuň sahypasyna geçiň." },
  productMenuExpand: { ru: "Развернуть меню товаров", tr: "Ürün menüsünü genişlet", en: "Expand product menu", tk: "Haryt menýusyny giňelt" },
  productMenuCollapse: { ru: "Свернуть меню товаров", tr: "Ürün menüsünü daralt", en: "Collapse product menu", tk: "Haryt menýusyny daralt" },
  productMenuClose: { ru: "Закрыть меню товаров", tr: "Ürün menüsünü kapat", en: "Close product menu", tk: "Haryt menýusyny ýap" },
  productMenuAll: { ru: "Все товары", tr: "Tüm ürünler", en: "All products", tk: "Ähli harytlar" },
  productMenuRetry: { ru: "Повторить загрузку", tr: "Yeniden yükle", en: "Try loading again", tk: "Täzeden ýükle" },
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
  vpnReady: { ru: "Ваш VPN готов", tr: "VPN’in hazır", en: "Your VPN is ready", tk: "VPN-iňiz taýýar" },
  vpnWelcome: { ru: "Спасибо, что выбрали ShopZara. Осталось добавить подписку в приложение и подключиться.", tr: "ShopZara’yı seçtiğin için teşekkürler. Aboneliğini uygulamaya ekle, ardından bağlan.", en: "Thanks for choosing ShopZara. Add your subscription to an app, then connect.", tk: "ShopZara-ny saýlanyňyz üçin sag boluň. Abunalygy programma goşuň, soňra birikiň." },
  vpnPreparing: { ru: "Подписка оформлена — готовим ключ", tr: "Aboneliğin alındı — anahtar hazırlanıyor", en: "Subscription purchased — preparing your key", tk: "Abunalyk alyndy — açar taýýarlanýar" },
  vpnPreparingHint: { ru: "Оплата прошла. Ключ появится в карточке, когда будет готов. Если нужна помощь, напишите в поддержку.", tr: "Ödemen tamamlandı. Anahtar hazır olduğunda kartında görünecek. Yardım için desteğe yazabilirsin.", en: "Your payment is complete. The key will appear in your card when ready. Contact support if you need help.", tk: "Tölegiňiz tamamlandy. Açar taýýar bolanda kartada görüner. Kömek gerek bolsa goldawa ýazyň." },
  vpnKeyHint: { ru: "Ключ появится здесь, когда будет готов. Если нужна помощь, напишите в поддержку.", tr: "Anahtar hazır olduğunda burada görünecek. Yardım için desteğe yazabilirsin.", en: "Your key will appear here when ready. Contact support if you need help.", tk: "Açar taýýar bolanda şu ýerde görüner. Kömek gerek bolsa goldawa ýazyň." },
  vpnSetup: { ru: "Настроить VPN", tr: "VPN’i kur", en: "Set up VPN", tk: "VPN-i sazla" },
  vpnActive: { ru: "Подписка активна", tr: "Abonelik aktif", en: "Subscription active", tk: "Abunalyk işjeň" },
  vpnExpired: { ru: "Срок истёк", tr: "Süresi doldu", en: "Expired", tk: "Möhleti gutardy" },
  vpnDaysLeft: { ru: "Осталось дней", tr: "Kalan gün", en: "Days remaining", tk: "Galan gün" },
  vpnExpires: { ru: "Дата окончания", tr: "Bitiş tarihi", en: "Expiry date", tk: "Gutaryş senesi" },
  vpnQuota: { ru: "Трафик на весь срок", tr: "Abonelik boyunca kota", en: "Full-term allowance", tk: "Tutuş möhlet üçin trafik" },
  vpnQuotaHint: { ru: "Без ежемесячного сброса. Это общий лимит, не остаток трафика.", tr: "Aylık sıfırlama yok. Bu toplam kotandır, kalan trafik değil.", en: "No monthly reset. This is your total allowance, not remaining traffic.", tk: "Aýlyk täzelenme ýok. Bu umumy çäk, galan trafik däl." },
  vpnLink: { ru: "Ссылка подписки", tr: "Abonelik bağlantısı", en: "Subscription link", tk: "Abunalyk salgysy" },
  vpnLinkHint: { ru: "Личная ссылка — не передавайте её другим.", tr: "Bu bağlantı sana özeldir; başkalarıyla paylaşma.", en: "This link is private — do not share it.", tk: "Bu salgysy şahsy — başgalar bilen paýlaşmaň." },
  vpnCopyLink: { ru: "Скопировать ссылку", tr: "Bağlantıyı kopyala", en: "Copy subscription link", tk: "Salgyny göçür" },
  copyFailed: { ru: "Не удалось скопировать. Выделите ссылку и скопируйте вручную.", tr: "Kopyalanamadı. Bağlantıyı seçip elle kopyalayabilirsin.", en: "Could not copy. Select the link and copy it manually.", tk: "Göçürip bolmady. Salgyny saýlap el bilen göçüriň." },
  vpnChooseDevice: { ru: "Выберите устройство", tr: "Cihazını seç", en: "Choose your device", tk: "Enjamyňyzy saýlaň" },
  vpnInstall: { ru: "Установить приложение", tr: "Uygulamayı indir", en: "Download app", tk: "Programmany ýükle" },
  vpnInstallHint: { ru: "Установите выбранное приложение из официального магазина или страницы релизов.", tr: "Seçtiğin uygulamayı resmi mağazadan veya sürüm sayfasından indir.", en: "Install the selected app from its official store or releases page.", tk: "Saýlanan programmany resmi dükandan ýa-da goýberiliş sahypasyndan ýükläň." },
  vpnImport: { ru: "Добавить подписку", tr: "Aboneliği ekle", en: "Add your subscription", tk: "Abunalygy goş" },
  vpnImportHint: { ru: "Скопируйте ссылку выше. В приложении нажмите «+» и выберите импорт из буфера обмена.", tr: "Yukarıdaki bağlantıyı kopyala. Uygulamada “+” düğmesine basıp panodan içe aktarmayı seç.", en: "Copy the link above. In the app, tap “+” and choose import from clipboard.", tk: "Ýokardaky salgyny göçüriň. Programmada “+” basyň we buferden import etmegi saýlaň." },
  vpnConnect: { ru: "Подключиться", tr: "Bağlan", en: "Connect", tk: "Birik" },
  vpnConnectHint: { ru: "Обновите список серверов, выберите доступный сервер и включите VPN. Разрешите VPN-подключение, если устройство спросит.", tr: "Sunucu listesini güncelle, kullanılabilir bir sunucu seç ve VPN’i aç. Cihazın sorarsa VPN bağlantısına izin ver.", en: "Refresh the server list, choose an available server and turn on VPN. Allow the VPN connection if your device asks.", tk: "Serwer sanawyny täzeläň, elýeterli serweri saýlaň we VPN-i açyň. Enjamyňyz sorasa VPN birikmesine rugsat beriň." },
  vpnHelp: { ru: "Не получается подключиться?", tr: "Bağlanmakta zorlanıyor musun?", en: "Need a hand connecting?", tk: "Birikmekde kömek gerekmi?" },
  dismiss: { ru: "Закрыть сообщение", tr: "Mesajı kapat", en: "Dismiss message", tk: "Habary ýap" },
  gift: { ru: "Подарок", tr: "Hediye", en: "Gift", tk: "Sowgat" },
  shop: { ru: "Магазин", tr: "Mağaza", en: "Shop", tk: "Dükan" },
  shopSub: { ru: "Подписки, аккаунты и игровая валюта с оплатой с баланса.", tr: "Abonelikler, hesaplar ve oyun parası; bakiyenden ödenir.", en: "Subscriptions, accounts and game currency, paid from your balance.", tk: "Abunalar, hasaplar we oýun puly; balansdan tölenýär." },
  shopEmpty: { ru: "В этой категории пока нет товаров.", tr: "Bu kategoride henüz ürün yok.", en: "No products in this category yet.", tk: "Bu kategoriýada entek haryt ýok." },
  catAll: { ru: "Все", tr: "Hepsi", en: "All", tk: "Hemmesi" },
  cat_streaming: { ru: "Кино и сериалы", tr: "Film ve dizi", en: "Streaming", tk: "Kino we serial" },
  cat_music: { ru: "Музыка", tr: "Müzik", en: "Music", tk: "Aýdym-saz" },
  cat_ai: { ru: "Нейросети", tr: "Yapay zekâ", en: "AI tools", tk: "Emeli aň" },
  cat_games: { ru: "Игры", tr: "Oyunlar", en: "Games", tk: "Oýunlar" },
  shopPayIn: { ru: "Валюта оплаты", tr: "Ödeme para birimi", en: "Pay in", tk: "Töleg walýutasy" },
  cat_social: { ru: "Соцсети и мессенджеры", tr: "Sosyal ve mesajlaşma", en: "Social & messengers", tk: "Sosial we messenjerler" },
  cat_cards: { ru: "Подарочные карты", tr: "Hediye kartları", en: "Gift cards", tk: "Sowgat kartlary" },
  cat_other: { ru: "Другое", tr: "Diğer", en: "Other", tk: "Beýleki" },
  priceFrom: { ru: "от", tr: "başlangıç", en: "from", tk: "başlap" },
  shopUnavailable: { ru: "Недоступно в вашей валюте", tr: "Senin para biriminde satışta değil", en: "Not sold in your currency", tk: "Siziň walýutaňyzda satylmaýar" },
  shopChoose: { ru: "Выберите вариант", tr: "Seçeneğini belirle", en: "Choose an option", tk: "Görnüşi saýlaň" },
  shopInstant: { ru: "Есть в наличии — данные придут сразу после оплаты.", tr: "Stokta var — bilgiler ödemeden hemen sonra gelir.", en: "In stock — details arrive right after payment.", tk: "Ammarda bar — maglumat tölegden soň derrew gelýär." },
  shopManual: { ru: "После оплаты заказ выдаст администратор.", tr: "Ödemeden sonra siparişi yönetici teslim eder.", en: "After payment an administrator delivers the order.", tk: "Tölegden soň sargydy administrator berýär." },
  shopLogin: { ru: "Войти, чтобы купить", tr: "Satın almak için giriş yap", en: "Sign in to buy", tk: "Satyn almak üçin giriň" },
  shopNotFound: { ru: "Товар не найден или снят с продажи.", tr: "Ürün bulunamadı veya satıştan kaldırıldı.", en: "This product was not found or is no longer sold.", tk: "Haryt tapylmady ýa-da satuwdan aýryldy." },
  shopBack: { ru: "Назад в магазин", tr: "Mağazaya dön", en: "Back to shop", tk: "Dükana dolan" },
  shopBalance: { ru: "Ваш баланс", tr: "Bakiyen", en: "Your balance", tk: "Balansyňyz" },
  shopTopup: { ru: "Пополнить баланс", tr: "Bakiye yükle", en: "Top up balance", tk: "Balansy doldur" },
  myOrders: { ru: "Мои заказы", tr: "Siparişlerim", en: "My orders", tk: "Sargytlarym" },
  orderDelivered: { ru: "Выдан", tr: "Teslim edildi", en: "Delivered", tk: "Berildi" },
  orderPending: { ru: "Готовится", tr: "Hazırlanıyor", en: "Being prepared", tk: "Taýýarlanýar" },
  orderCancelled: { ru: "Отменён, деньги возвращены", tr: "İptal edildi, para iade edildi", en: "Cancelled and refunded", tk: "Ýatyryldy, pul gaýtaryldy" },
  orderPendingHint: { ru: "Заказ оплачен. Администратор выдаст его, и данные появятся здесь.", tr: "Sipariş ödendi. Yönetici teslim edince bilgiler burada görünecek.", en: "Your order is paid. The details will appear here once an administrator delivers it.", tk: "Sargyt tölendi. Administrator berenden soň maglumat şu ýerde görner." },
  orderData: { ru: "Данные заказа", tr: "Sipariş bilgileri", en: "Order details", tk: "Sargyt maglumaty" },
  orderCopy: { ru: "Скопировать", tr: "Kopyala", en: "Copy", tk: "Göçür" },
  orderDoneInstant: { ru: "Оплачено. Данные заказа уже в кабинете.", tr: "Ödendi. Sipariş bilgilerin panelinde hazır.", en: "Paid. Your order details are ready in the dashboard.", tk: "Tölendi. Sargyt maglumaty kabinetde taýýar." },
  orderDoneManual: { ru: "Оплачено. Администратор выдаст заказ.", tr: "Ödendi. Siparişi yönetici teslim edecek.", en: "Paid. An administrator will deliver your order.", tk: "Tölendi. Sargydy administrator berer." },
  err_note_required: { ru: "Заполните поле с данными для заказа.", tr: "Sipariş için istenen bilgiyi yaz.", en: "Fill in the detail requested for this order.", tk: "Sargyt üçin soralýan maglumaty ýazyň." },
  err_not_available: { ru: "Сейчас это недоступно.", tr: "Bu şu an satışta değil.", en: "This is not available right now.", tk: "Bu häzir elýeterli däl." },
  exchange: { ru: "Обмен валют", tr: "Döviz", en: "Exchange", tk: "Walýuta alyş-çalşy" },
  exchangeSub: { ru: "Оставьте заявку — администратор свяжется в чате поддержки и проведёт обмен.", tr: "Talep bırak; yönetici destek sohbetinden yazıp işlemi tamamlar.", en: "Leave a request — an administrator will message you in support chat and complete the exchange.", tk: "Arza galdyryň — administrator goldaw çatynda ýazyp alyş-çalşy tamamlar." },
  exchangeNone: { ru: "Курсы пока не опубликованы.", tr: "Henüz yayında kur yok.", en: "No rates are published yet.", tk: "Entek kurs çap edilmedi." },
  exchangeGive: { ru: "Отдаёте", tr: "Verdiğin", en: "You give", tk: "Berýäňiz" },
  exchangeGet: { ru: "Получаете", tr: "Aldığın", en: "You get", tk: "Alýaňyz" },
  exchangeRate: { ru: "Курс", tr: "Kur", en: "Rate", tk: "Kurs" },
  exchangeDetails: { ru: "Куда отправить деньги", tr: "Paranın gönderileceği yer", en: "Where to send your money", tk: "Puly nirä ibermeli" },
  exchangeDetailsHint: { ru: "Номер карты, телефон или адрес кошелька", tr: "Kart numarası, telefon veya cüzdan adresi", en: "Card number, phone or wallet address", tk: "Kart belgisi, telefon ýa-da gapjyk salgysy" },
  exchangeSubmit: { ru: "Оставить заявку", tr: "Talep oluştur", en: "Send request", tk: "Arza iber" },
  exchangeLogin: { ru: "Войти, чтобы оставить заявку", tr: "Talep için giriş yap", en: "Sign in to send a request", tk: "Arza üçin giriň" },
  exchangeMin: { ru: "Минимум", tr: "En az", en: "Minimum", tk: "Iň az" },
  exchangeMax: { ru: "Максимум", tr: "En çok", en: "Maximum", tk: "Iň köp" },
  exchangeMine: { ru: "Мои заявки", tr: "Taleplerim", en: "My requests", tk: "Arzalarym" },
  exchangeDone: { ru: "Выполнено", tr: "Tamamlandı", en: "Completed", tk: "Tamamlandy" },
  exchangeMsg: { ru: "Заявка на обмен", tr: "Döviz talebi", en: "Exchange request", tk: "Alyş-çalyş arzasy" },
  err_too_many_pending: { ru: "У вас уже есть 3 открытые заявки. Дождитесь ответа.", tr: "Zaten 3 açık talebin var. Yanıtı bekle.", en: "You already have 3 open requests. Please wait for a reply.", tk: "Eýýäm 3 açyk arzaňyz bar. Jogaba garaşyň." },
  err_bad_amount: { ru: "Проверьте сумму: она вне допустимых пределов.", tr: "Tutarı kontrol et: izin verilen aralığın dışında.", en: "Check the amount: it is outside the allowed range.", tk: "Mukdary barlaň: rugsat edilen çäkden daşary." },
  err_details_required: { ru: "Укажите, куда отправить деньги.", tr: "Paranın gönderileceği yeri yaz.", en: "Tell us where to send your money.", tk: "Puly nirä ibermelidigini ýazyň." },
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
  if (m.includes("note_required")) return "err_note_required";
  if (m.includes("not_available")) return "err_not_available";
  if (m.includes("too_many_pending")) return "err_too_many_pending";
  if (m.includes("bad_amount")) return "err_bad_amount";
  if (m.includes("details_required")) return "err_details_required";
  return null;
}
