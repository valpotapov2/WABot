/**
 * OrderEvents.ts — все возможные события order-машины
 *
 * Используются в handler-файлах вместо ручного присвоения state.state
 *
 * Пример до:
 *   state.state = "collectionTo";
 *   await ctx.storage.push(ctx.userID, state);
 *
 * Пример после:
 *   await orderFSM.send(ctx, OrderEvents.LOCATION_RECEIVED, state);
 */

export const OrderEvents = {
    // ── collectionFrom ──────────────────────────────────────
    /** Получены координаты или адрес точки А (gruzvill / truck) */
    LOCATION_FROM_RECEIVED:         "LOCATION_FROM_RECEIVED",
    /** Получены координаты точки А (children — только GPS) */
    LOCATION_FROM_RECEIVED_COORDS:  "LOCATION_FROM_RECEIVED_COORDS",
    /** Адрес точки А не распознан */
    LOCATION_FROM_ERROR:            "LOCATION_FROM_ERROR",

    // ── collectionTo ─────────────────────────────────────────
    /** Получены координаты или адрес точки Б */
    LOCATION_TO_RECEIVED:           "LOCATION_TO_RECEIVED",
    /** Адрес точки Б не распознан */
    LOCATION_TO_ERROR:              "LOCATION_TO_ERROR",

    // ── collectionHowManyPeople ──────────────────────────────
    /** Число пассажиров введено корректно (gruzvill — стандартный путь) */
    PEOPLE_COUNT_OK:                "PEOPLE_COUNT_OK",
    /** children: число пассажиров введено — переход к collectionShowCarClass */
    PEOPLE_COUNT_OK_CHILDREN:       "PEOPLE_COUNT_OK_CHILDREN",
    /** Некорректный ввод */
    PEOPLE_COUNT_ERROR:             "PEOPLE_COUNT_ERROR",
    /** Специфично для gruzvill/truck: несколько классов авто, координаты чёткие */
    PEOPLE_COUNT_MULTI_CLASS:       "PEOPLE_COUNT_MULTI_CLASS",
    /** Специфично для gruzvill/truck: координаты не распознаны → прямой выбор */
    PEOPLE_COUNT_NO_COORDS:         "PEOPLE_COUNT_NO_COORDS",
    /** Один класс авто — пропустить выбор */
    PEOPLE_COUNT_SINGLE_CLASS:      "PEOPLE_COUNT_SINGLE_CLASS",

    // ── collectionShowCarClass ───────────────────────────────
    /** Пользователь хочет выбрать класс */
    SHOW_CAR_CLASS_YES:             "SHOW_CAR_CLASS_YES",
    /** Пользователь отказался от выбора класса */
    SHOW_CAR_CLASS_NO:              "SHOW_CAR_CLASS_NO",

    // ── collectionCarClass ───────────────────────────────────
    /** Класс выбран */
    CAR_CLASS_SELECTED:             "CAR_CLASS_SELECTED",
    /** Выбор "без класса" (00) */
    CAR_CLASS_NONE:                 "CAR_CLASS_NONE",
    /** Некорректный ввод */
    CAR_CLASS_ERROR:                "CAR_CLASS_ERROR",

    // ── collectionShowAdditionalOptions ─────────────────────
    /** Пользователь хочет выбрать доп. опции */
    SHOW_OPTIONS_YES:               "SHOW_OPTIONS_YES",
    /** Пользователь пропускает доп. опции */
    SHOW_OPTIONS_NO:                "SHOW_OPTIONS_NO",

    // ── collectionAdditionalOptions ──────────────────────────
    /** Опции выбраны корректно */
    OPTIONS_SELECTED:               "OPTIONS_SELECTED",
    /** Пропустить без опций (ввод "0") */
    OPTIONS_SKIP:                   "OPTIONS_SKIP",
    /** Неверный id опции */
    OPTIONS_ERROR:                  "OPTIONS_ERROR",

    // ── collectionWhen ───────────────────────────────────────
    /** Время введено и разобрано успешно */
    WHEN_TIME_OK:                   "WHEN_TIME_OK",
    /** "Сейчас" */
    WHEN_NOW:                       "WHEN_NOW",
    /** Voting-режим (gruzvill / truck) */
    WHEN_VOTING:                    "WHEN_VOTING",
    /** Ошибка парсинга времени / время в прошлом */
    WHEN_ERROR:                     "WHEN_ERROR",

    // ── collectionOrderConfirm ───────────────────────────────
    /** Подтверждение стандартного заказа */
    CONFIRM_STANDARD:               "CONFIRM_STANDARD",
    /** truck only: подтверждение в trip-режиме */
    CONFIRM_TRIP:                   "CONFIRM_TRIP",
    /** Voting-подтверждение */
    CONFIRM_VOTING:                 "CONFIRM_VOTING",
    /** Отказ от подтверждения */
    CONFIRM_DECLINE:                "CONFIRM_DECLINE",

    // ── children_docs ─────────────────────────────────────────
    /** Документ принят (нажато "1") */
    DOC_ACCEPTED:                   "DOC_ACCEPTED",
    /** Документ отклонён */
    DOC_DECLINED:                   "DOC_DECLINED",

    // ── children_collectionTime ──────────────────────────────
    /** Количество часов введено */
    CHILDREN_TIME_OK:               "CHILDREN_TIME_OK",
    CHILDREN_TIME_ERROR:            "CHILDREN_TIME_ERROR",

    // ── children_collectionChildrenCount ────────────────────
    /** Количество детей введено */
    CHILDREN_COUNT_OK:              "CHILDREN_COUNT_OK",
    CHILDREN_COUNT_ERROR:           "CHILDREN_COUNT_ERROR",

    // ── children_collectionSelectBabySisterRange ─────────────
    /** Выбраны "все доступные" няни */
    BABYSISTER_RANGE_ALL:           "BABYSISTER_RANGE_ALL",
    /** Выбор по районам (stub) */
    BABYSISTER_RANGE_DISTRICT:      "BABYSISTER_RANGE_DISTRICT",
    BABYSISTER_RANGE_ERROR:         "BABYSISTER_RANGE_ERROR",

    // ── children_collectionSelectBabySister ──────────────────
    /** Конкретные няни выбраны */
    BABYSISTER_SELECTED:            "BABYSISTER_SELECTED",
    BABYSISTER_ERROR:               "BABYSISTER_ERROR",

    // ── Глобальные ───────────────────────────────────────────
    /** Команда "0" — отмена создания заказа */
    CANCEL:                         "CANCEL",
    /** Возврат из childrenProfile machine обратно в order machine */
    CHILDREN_PROFILE_DONE:          "CHILDREN_PROFILE_DONE",
} as const;

export type OrderEvent = typeof OrderEvents[keyof typeof OrderEvents];
