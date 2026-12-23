/* 
    ==========================================================
    ЕДИНЫЙ СКРИПТ САЙТА «ЗЕРНО»
    1) Кнопки «Подробнее» — плавное раскрытие описаний
    2) Слайдер меню — листание страниц стрелками и точками
    3) Бургер-меню — открытие/закрытие мобильной навигации
    4) Форма бронирования — модальное окно, валидация,
       ограничение по рабочему времени кофейни
    5) Кнопка «Наверх» — плавный скролл к началу страницы
    6) Ресайз окна — пересчёт высоты открытых описаний

    Весь код завёрнут в DOMContentLoaded: гарантируем, что DOM
    уже построен, когда скрипт начинает искать элементы. Иначе
    querySelector может вернуть null, если файл загрузится раньше HTML.
    ========================================================== 
*/
document.addEventListener('DOMContentLoaded', () => {
        const detailButtons = document.querySelectorAll(
        '.menu-section .btn-purple, .advantages-section .btn-purple'
    );

    detailButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const isExpanded = btn.getAttribute('aria-expanded') === 'true';
            const card = btn.closest('.menu-item, .advantage-item, .advantage-card');

            // Поиск целевого блока текста: по aria-controls,
            // затем запасной способ — внутри карточки
            let textBlock = null;
            const targetId = btn.getAttribute('aria-controls');
            if (targetId) {
                textBlock = document.getElementById(targetId);
            }
            if (!textBlock && card) {
                textBlock = card.querySelector('.menu-item__text, .advantage-card__text');
            }
            if (!textBlock) return;

            if (isExpanded) {
                /* ---- ЗАКРЫВАЕМ ---- */
                textBlock.style.maxHeight = textBlock.scrollHeight + 'px';
                textBlock.classList.remove('is-open');
                requestAnimationFrame(() => {
                    textBlock.style.maxHeight = '0px';
                });
                if (card) card.classList.remove('is-open');
                btn.setAttribute('aria-expanded', 'false');
            } else {
                /* ---- АККОРДЕОН: закрываем все другие открытые блоки.
                     ВАЖНО: без обратного слэша перед $ — шаблонная
                     строка должна подставить реальный id блока,
                     иначе селектор ничего не найдёт ---- */
                document.querySelectorAll(
                    '.menu-item__text.is-open, .advantage-card__text.is-open'
                ).forEach(openBlock => {
                    if (openBlock === textBlock) return; // свой не трогаем

                    const otherBtn = document.querySelector(`[aria-controls="${openBlock.id}"]`);
                    const otherCard = otherBtn
                        ? otherBtn.closest('.menu-item, .advantage-item, .advantage-card')
                        : null;

                    openBlock.style.maxHeight = openBlock.scrollHeight + 'px';
                    openBlock.classList.remove('is-open');
                    requestAnimationFrame(() => {
                        openBlock.style.maxHeight = '0px';
                    });
                    if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
                    if (otherCard) otherCard.classList.remove('is-open');
                });

                /* ---- ОТКРЫВАЕМ ТЕКУЩИЙ БЛОК ----
                   ФИКС ОБРЕЗКИ: перед измерением отключаем transition.
                   Иначе padding из .is-open начинал анимироваться
                   с нуля, и scrollHeight возвращал высоту без отступов */
                textBlock.style.transition = 'none';       // 1. отключаем анимацию

                textBlock.classList.add('is-open');        // 2. padding применится сразу
                textBlock.style.maxHeight = 'none';        // 3. снимаем ограничение
                const fullHeight = textBlock.scrollHeight; // 4. точная высота С отступами

                textBlock.style.maxHeight = '0px';         // 5. точка старта анимации
                void textBlock.offsetHeight;               // 6. принудительный reflow:
                                                           //    фиксируем 0 до возврата transition
                textBlock.style.transition = '';           // 7. возвращаем анимацию из CSS

                requestAnimationFrame(() => {              // 8. анимируем 0 -> полная высота
                    textBlock.style.maxHeight = fullHeight + 'px';
                });

                if (card) card.classList.add('is-open');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
    });


    /* 
        ======================================================
        ЧАСТЬ 2. СЛАЙДЕР МЕНЮ
        ------------------------------------------------------
        Страницы двигаются через translateX в ПРОЦЕНТАХ:
        -100% сдвигает ленту на ширину одного окна слайда.
        Проценты считаются от ширины самого трека, поэтому
        пересчёт пикселей при ресайзе окна не нужен вообще.
        Точки навигации опциональны: если в HTML нет
        .menu-slider__dot, цикл просто не выполнится.
        ====================================================== 
    */
    const track   = document.querySelector('.menu-slider__track');
    const prevBtn = document.querySelector('.menu-slider__arrow--prev');
    const nextBtn = document.querySelector('.menu-slider__arrow--next');
    const dots    = document.querySelectorAll('.menu-slider__dot');
    const pages   = document.querySelectorAll('.menu-slider__page');

    // Защитная проверка: инициализируем слайдер только тогда,
    // когда вся необходимая разметка реально найдена на странице
    if (track && prevBtn && nextBtn && pages.length > 0) {
        let currentPage = 0;                 // активная страница (индекс с 0)
        const totalPages = pages.length;     // всего страниц в ленте

        // Переключение на страницу n с клампом по границам
        function goToPage(n) {
            // Math.max/Math.min не дают выйти за пределы:
            // n не может стать меньше 0 или больше последнего слайда
            currentPage = Math.max(0, Math.min(totalPages - 1, n));

            // Сдвиг ленты: 0% — первая страница, -100% — вторая и т.д.
            track.style.transform = `translateX(-${currentPage * 100}%)`;

            // Подсветка активной точки: is-active у текущей, снятие у остальных
            dots.forEach((dot, i) => {
                dot.classList.toggle('is-active', i === currentPage);
            });

            // Стрелки: на крайних страницах гасим ненужную,
            // чтобы пользователь не кликал «в пустоту»
            prevBtn.disabled = currentPage === 0;
            nextBtn.disabled = currentPage === totalPages - 1;
        }

        prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
        nextBtn.addEventListener('click', () => goToPage(currentPage + 1));

        // Клик по точке ведёт на соответствующую страницу;
        // номер страницы лежит в data-атрибуте data-page
        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                goToPage(Number(dot.dataset.page));
            });
        });

        // Стартовая синхронизация: первая страница,
        // стрелка «назад» сразу неактивна
        goToPage(0);
    }

    /* 
        ======================================================
        ЧАСТЬ 3. БУРГЕР-МЕНЮ
        ------------------------------------------------------
        Класс .active управляет и иконкой (крестик в CSS),
        и видимостью панели. aria-expanded / aria-hidden
        дублируют состояние для вспомогательных технологий.
        ====================================================== 
    */
    const burgerBtn = document.querySelector('.burger-menu');
    const mobileNav = document.querySelector('.mobile-nav');

    if (burgerBtn && mobileNav) {
        // Замыкание: единая функция закрытия, чтобы не дублировать
        // код в двух местах (клик по бургеру и клик по ссылке)
        const closeMobileNav = () => {
            mobileNav.classList.remove('active');
            burgerBtn.classList.remove('active');
            burgerBtn.setAttribute('aria-expanded', 'false');
            burgerBtn.setAttribute('aria-label', 'Открыть меню');
            mobileNav.setAttribute('aria-hidden', 'true');
        };

        burgerBtn.addEventListener('click', () => {
            const isExpanded = burgerBtn.getAttribute('aria-expanded') === 'true';

            // toggle с вторым аргументом: добавить класс, если true,
            // снять, если false — надёжнее, чем «вслепую» переключение
            mobileNav.classList.toggle('active', !isExpanded);
            burgerBtn.classList.toggle('active', !isExpanded);

            burgerBtn.setAttribute('aria-expanded', String(!isExpanded));
            // Меняем и подпись кнопки: скринридер озвучит
            // «Закрыть меню», пока панель открыта
            burgerBtn.setAttribute('aria-label', isExpanded ? 'Открыть меню' : 'Закрыть меню');
            mobileNav.setAttribute('aria-hidden', String(isExpanded));
        });

        // Клик по любому пункту меню закрывает панель:
        // якорный переход сработает через scroll-behavior: smooth
        mobileNav.querySelectorAll('.mobile-nav-link').forEach(link => {
            link.addEventListener('click', closeMobileNav);
        });
    }

    /* 
        ======================================================
        ЧАСТЬ 4. ФОРМА БРОНИРОВАНИЯ (МОДАЛЬНЫЕ ОКНА)
        ------------------------------------------------------
        Сценарий по макету:
        1) Клик по «Забронировать столик» — открывается форма.
        2) Кнопка «Забронировать» неактивна для сценария,
           пока не поставлен чекбокс согласия (проверяется и
           браузером через required, и JS для надёжности).
        3) Время брони ограничено рабочим расписанием кофейни:
           Пн–Пт 08:00–21:00, Сб–Вс 09:00–22:00. Логика в 4.5–4.6.
        4) После отправки — форма закрывается, всплывает окно
           «Спасибо! Мы перезвоним в течение 15 минут».
        Окна закрываются: крестиком, кликом по затемнению,
        кнопкой «Закрыть».
        ====================================================== 
    */
    // Кнопка из hero-секции, открывающая форму.
    // Селектор .hero__btn — точный; запасной вариант
    // (ссылка на #contacts) оставлен для совместимости
    const openBookingBtn = document.querySelector('.hero__btn');

    const bookingModal = document.getElementById('booking-modal');
    const confirmModal = document.getElementById('confirm-modal');
    const bookingForm  = document.getElementById('booking-form');

    // Все кнопки закрытия: крестики в обоих окнах
    // и кнопка «Закрыть» в окне подтверждения
    const closeButtons = document.querySelectorAll('.modal-close, .btn-booking-close');

    /* --- 4.1. Открытие формы бронирования --- */
    if (openBookingBtn && bookingModal) {
        openBookingBtn.addEventListener('click', (e) => {
            // preventDefault: отменяем стандартный прыжок по якорю
            // #contacts — вместо этого открываем модальное окно
            e.preventDefault();

            bookingModal.classList.add('active');
            bookingModal.setAttribute('aria-hidden', 'false');
        });
    }

    /* --- 4.2. Универсальная функция закрытия модалки ---
       Принимает элемент окна и снимает с него .active
       плюс возвращает aria-hidden — одна функция вместо
       повторов кода в трёх обработчиках */
    const closeModal = (modal) => {
        if (!modal) return; // защита от null — окно могло не найтись
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
    };

    /* --- 4.3. Закрытие по крестикам и кнопке «Закрыть» --- */
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // closest('.modal') находит родительское окно кнопки:
            // закрывается именно тот модал, где нажали крестик
            closeModal(btn.closest('.modal'));
        });
    });

    /* --- 4.4. Закрытие по клику на затемнение ---
       Пользовательский стандарт: клик мимо окна закрывает его */
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', () => {
            closeModal(overlay.closest('.modal'));
        });
    });

    /* 
        ------------------------------------------------------
        4.5. РАБОЧЕЕ ВРЕМЯ КОФЕЙНИ
        ------------------------------------------------------
        Расписание строго из подвала сайта:
        Пн–Пт 08:00–21:00, Сб–Вс 09:00–22:00.
        Ключ — номер дня недели по getDay():
        0 = воскресенье, 1 = понедельник, ..., 6 = суббота.
        Значение — массив [час открытия, час закрытия]:
        закрытие трактуем как «в этот час уже не работаем»,
        поэтому последняя возможная запись — '20:59' в будни
        и '21:59' в выходные.
        ------------------------------------------------------ 
    */
    const WORK_HOURS = {
        0: [9, 22],   // Вс: 09:00–22:00
        1: [8, 21],   // Пн: 08:00–21:00
        2: [8, 21],   // Вт: 08:00–21:00
        3: [8, 21],   // Ср: 08:00–21:00
        4: [8, 21],   // Чт: 08:00–21:00
        5: [8, 21],   // Пт: 08:00–21:00
        6: [9, 22]    // Сб: 09:00–22:00
    };

    // Поля формы, с которыми работает логика времени.
    // Ищем один раз и храним в константах — дешевле,
    // чем дёргать getElementById при каждом изменении
    const dateInput = document.getElementById('b-date');
    const timeInput = document.getElementById('b-time');

    /* 
        --- 4.6. Ограничение выбора даты и времени ---
        Две задачи:
        1) dateInput.min = «сегодня» — прошедшие дни выбрать нельзя
           (браузер не даст и подсветит поле как невалидное);
        2) при смене даты пересчитываем допустимый диапазон времени
           (min/max на <input type="time">) по расписанию этого дня.
        ------------------------------------------------------ 
    */
    const updateTimeBounds = () => {
        if (!timeInput || !dateInput) return;

        // 1) Запрещаем выбор прошедших дат:
        //    формируем «сегодня» в формате YYYY-MM-DD.
        //    НЕ используем toISOString(): он даёт UTC-время, и вечером
        //    (после 22:00 по московскому) «сегодня» уехало бы на завтра.
        //    Ручное форматирование с padStart(2, '0') даёт локальную дату.
        const now = new Date();
        const todayStr = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, '0'),
            String(now.getDate()).padStart(2, '0')
        ].join('-');
        dateInput.min = todayStr;

        // 2) Если дата ещё не выбрана — снимаем ограничения времени,
        //    чтобы поле не выглядело «сломанным» до выбора даты
        if (!dateInput.value) {
            timeInput.removeAttribute('min');
            timeInput.removeAttribute('max');
            return;
        }

        // new Date('YYYY-MM-DD') создаёт дату в локальном часовом поясе,
        // getDay() даёт день недели (0 = воскресенье) — по нему
        // достаём расписание из WORK_HOURS
        const day = new Date(dateInput.value).getDay();
        const [openHour, closeHour] = WORK_HOURS[day];

        // min — час открытия (например '08:00'),
        // max — последняя минута перед закрытием ('20:59' / '21:59')
        timeInput.min = `${String(openHour).padStart(2, '0')}:00`;
        timeInput.max = `${String(closeHour - 1).padStart(2, '0')}:59`;

        // Если время уже было выбрано и новые рамки его исключают —
        // сбрасываем поле, чтобы пользователь не отправил
        // недопустимое значение по привычке
        if (timeInput.value) {
            const value = timeInput.value;
            if (value < timeInput.min || value > timeInput.max) {
                timeInput.value = '';
            }
        }
    };

    // Пересчитываем ограничения при каждом изменении даты
    if (dateInput) {
        dateInput.addEventListener('change', updateTimeBounds);
    }

    // При открытии формы сразу ставим min="сегодня" на дату,
    // даже если пользователь ничего ещё не менял
    if (openBookingBtn && bookingModal && dateInput) {
        // Добавляем обработчик на открытие окна: прогоняем
        // updateTimeBounds один раз, чтобы дата «с прошлого раза»
        // тоже перепроверилась
        openBookingBtn.addEventListener('click', () => {
            updateTimeBounds();
        });
    }

    /* --- 4.7. Отправка формы --- */
    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            // preventDefault: останавливаем перезагрузку страницы —
            // данные пока никуда не отправляются, только «имитация»
            e.preventDefault();

            // Проверка 1: чекбокс согласия (на случай обхода
            // HTML-валидации required через консоль):
            // пока нет согласия — бронь не оформляется
            const agreeCheckbox = document.getElementById('b-agree');
            if (!agreeCheckbox || !agreeCheckbox.checked) {
                alert('Необходимо дать согласие на обработку персональных данных.');
                return; // прерываем отправку
            }

            // Проверка 2: дата не в прошлом.
            // Сравниваем строки формата YYYY-MM-DD — они сравниваются
            // лексикографически, что для этого формата корректно.
            // Это страховка: min на input браузер обычно не пускает,
            // но значение могло быть подставлено через консоль
            if (dateInput && dateInput.value) {
                const now = new Date();
                const todayStr = [
                    now.getFullYear(),
                    String(now.getMonth() + 1).padStart(2, '0'),
                    String(now.getDate()).padStart(2, '0')
                ].join('-');

                if (dateInput.value < todayStr) {
                    alert('Нельзя забронировать столик на прошедшую дату. Выберите сегодняшнюю или будущую дату.');
                    return;
                }
            }

            // Проверка 3: время в рамках рабочего расписания.
            // Браузер не даст ввести вне min/max руками, но пользователь
            // мог обойти ограничения через консоль — поэтому
            // перепроверяем по расписанию подвала
            if (timeInput && timeInput.value && timeInput.min && timeInput.max) {
                const v = timeInput.value;
                if (v < timeInput.min || v > timeInput.max) {
                    alert('Кофейня работает с 08:00 до 21:00 в будни и с 09:00 до 22:00 в выходные. Выберите время в пределах этих часов.');
                    return;
                }
            }

            // Проверка 4: бронь на СЕГОДНЯ — время не в прошлом.
            // Если выбрана сегодняшняя дата, сравниваем выбранное
            // время с текущим: парсим часы и минуты и складываем
            // в минуты от начала суток для простого сравнения чисел
            if (dateInput && timeInput && dateInput.value && timeInput.value) {
                const now = new Date();
                const todayStr = [
                    now.getFullYear(),
                    String(now.getMonth() + 1).padStart(2, '0'),
                    String(now.getDate()).padStart(2, '0')
                ].join('-');

                if (dateInput.value === todayStr) {
                    // '20:45' -> [20, 45] -> 20*60 + 45 = 1245 минут
                    const [h, m] = timeInput.value.split(':').map(Number);
                    const selectedMinutes = h * 60 + m;
                    const nowMinutes = now.getHours() * 60 + now.getMinutes();

                    if (selectedMinutes <= nowMinutes) {
                        alert('Время уже прошло. Для брони на сегодня выберите время позже текущего.');
                        return;
                    }
                }
            }

            // Все проверки пройдены: собираем данные формы в объект
            // { name: '...', phone: '...', ... }
            // console.log — точка интеграции с реальным бэкендом:
            // здесь позже подставишь fetch() для отправки на сервер
            const formData = new FormData(bookingForm);
            const data = Object.fromEntries(formData.entries());
            console.log('Данные брони:', data);

            // Закрываем форму бронирования
            closeModal(bookingModal);

            // Открываем окно подтверждения (макет: «всплывает окно
            // с подтверждением»)
            if (confirmModal) {
                confirmModal.classList.add('active');
                confirmModal.setAttribute('aria-hidden', 'false');
            }

            // Очищаем поля после «отправки»:
            // при следующем открытии форма будет пустой.
            // reset() снимает и min/max на полях — при следующем
            // открытии updateTimeBounds() проставит их заново
            bookingForm.reset();
        });
    }

    /* 
        ======================================================
        ЧАСТЬ 5. КНОПКА «НАВЕРХ»
        ------------------------------------------------------
        Обработчик внутри DOMContentLoaded и с проверкой на null:
        если элемент не найдётся (опечатка, перенос кода),
        скрипт не упадёт с TypeError.
        ====================================================== 
    */
    const toTopBtn = document.querySelector('.btn-to-top');

    if (toTopBtn) {
        toTopBtn.addEventListener('click', (e) => {
            // preventDefault: отменяем стандартный прыжок по href="#",
            // который сработал бы мгновенно и без анимации
            e.preventDefault();

            window.scrollTo({
                top: 0,
                behavior: 'smooth' // плавная прокрутка средствами браузера
            });
        });
    }

    /* 
        ======================================================
        ЧАСТЬ 6. РЕСАЙЗ ОКНА
        ------------------------------------------------------
        Если пользователь открыл описание, а потом изменил
        ширину окна — текст переложится на другое число строк,
        и старый maxHeight станет неверным (обрежется или
        останется лишний «хвост»). Пересчитываем после ресайза.
        ====================================================== 
    */
    let resizeTimer;
    window.addEventListener('resize', () => {
        // Дебаунс: resize стреляет десятки раз в секунду,
        // а пересчёт нужен один — в конце «серии» событий.
        // 150 мс тишины считаем концом серии
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // Ищем ТОЛЬКО открытые блоки описаний:
            // закрытые пересчитывать не нужно — у них maxHeight и так 0
            document.querySelectorAll('.menu-item__text.is-open, .advantage-card__text.is-open')
                .forEach(block => {
                    block.style.maxHeight = block.scrollHeight + 'px';
                });
        }, 150);
    });
});