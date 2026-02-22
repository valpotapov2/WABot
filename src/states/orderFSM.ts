/**
 * orderFSM.ts — граф переходов order-машины для всех 3 конфигураций
 *
 * Структура:
 *   FSM<OrderMachine>(transitions)
 *
 * Конфигурации:
 *   gruzvill — такси / легковые
 *   truck    — грузоперевозки
 *   children — детское такси / няни
 *
 * Guards разделяют поведение между конфигурациями прямо в таблице.
 * Handler-файлы больше не пишут state.state вручную — только посылают события.
 */

import { FSM, TransitionMap } from "./FSM";
import { OrderMachine } from "./machines/orderMachine";
import { OrderEvents } from "./OrderEvents";
import { Context } from "../types/Context";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const is = (config: string) => (ctx: Context) => ctx.configName === config;
const isNot = (config: string) => (ctx: Context) => ctx.configName !== config;
const isOneOf = (...configs: string[]) => (ctx: Context) => configs.includes(ctx.configName);

// ─── Transition map ───────────────────────────────────────────────────────────

const transitions: TransitionMap<OrderMachine> = {

    // ════════════════════════════════════════════════════════════════
    // Документы children (только при первом заказе)
    // ════════════════════════════════════════════════════════════════

    children_docs_collectionPublicOffer: {
        [OrderEvents.DOC_ACCEPTED]: {
            target: "children_docs_collectionPrivacyPolicy",
        },
        [OrderEvents.DOC_DECLINED]: {
            // Остаёмся — handler покажет сообщение "невозможно без документов"
            target: undefined,
        },
    },

    children_docs_collectionPrivacyPolicy: {
        [OrderEvents.DOC_ACCEPTED]: {
            target: "children_docs_collectionLegalInformation",
        },
        [OrderEvents.DOC_DECLINED]: {
            target: undefined,
        },
    },

    children_docs_collectionLegalInformation: {
        [OrderEvents.DOC_ACCEPTED]: {
            // Документы подписаны → возврат к началу заказа
            target: "collectionFrom",
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Сбор маршрута
    // ════════════════════════════════════════════════════════════════

    collectionFrom: {
        [OrderEvents.LOCATION_FROM_RECEIVED]: {
            // gruzvill / truck: адрес или координаты
            target: "collectionTo",
            guard: isOneOf("gruzvill", "truck"),
        },
        [OrderEvents.LOCATION_FROM_RECEIVED_COORDS]: {
            // children: только GPS-координаты
            target: "children_collectionTime",
            guard: is("children"),
        },
        [OrderEvents.LOCATION_FROM_ERROR]: {
            // Остаёмся в текущем состоянии
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            // target=undefined → handler сам удаляет storage и отправляет сообщение
            target: undefined,
        },
    },

    collectionTo: {
        [OrderEvents.LOCATION_TO_RECEIVED]: {
            target: "collectionHowManyPeople",
        },
        [OrderEvents.LOCATION_TO_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Количество пассажиров / параметры груза
    // ════════════════════════════════════════════════════════════════

    collectionHowManyPeople: {
        [OrderEvents.PEOPLE_COUNT_OK]: {
            // gruzvill (не truck, не children): стандартный путь
            target: "collectionShowAdditionalOptions",
            guard: isNot("gruzvill"),
        },
        [OrderEvents.PEOPLE_COUNT_OK_CHILDREN]: {
            // children → сразу к выбору класса
            target: "collectionShowCarClass",
            guard: is("children"),
        },
        [OrderEvents.PEOPLE_COUNT_MULTI_CLASS]: {
            // gruzvill / truck: маршрут определён, несколько классов
            target: "collectionShowCarClass",
            guard: isOneOf("gruzvill", "truck"),
        },
        [OrderEvents.PEOPLE_COUNT_NO_COORDS]: {
            // gruzvill / truck: координаты не распознаны → прямой список классов
            target: "collectionCarClass",
            guard: isOneOf("gruzvill", "truck"),
        },
        [OrderEvents.PEOPLE_COUNT_SINGLE_CLASS]: {
            // gruzvill / truck: один класс → пропускаем выбор
            target: "collectionShowAdditionalOptions",
            guard: isOneOf("gruzvill", "truck"),
        },
        [OrderEvents.PEOPLE_COUNT_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Класс автомобиля
    // ════════════════════════════════════════════════════════════════

    collectionShowCarClass: {
        [OrderEvents.SHOW_CAR_CLASS_YES]: {
            // Показать список классов
            target: "collectionCarClass",
        },
        [OrderEvents.SHOW_CAR_CLASS_NO]: {
            // Пропустить / авто-выбор (Petti / Grand для gruzvill)
            target: "collectionShowAdditionalOptions",
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    collectionCarClass: {
        [OrderEvents.CAR_CLASS_SELECTED]: {
            target: "collectionShowAdditionalOptions",
        },
        [OrderEvents.CAR_CLASS_NONE]: {
            // "00" — без класса
            target: "collectionShowAdditionalOptions",
        },
        [OrderEvents.CAR_CLASS_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Дополнительные опции
    // ════════════════════════════════════════════════════════════════

    collectionShowAdditionalOptions: {
        [OrderEvents.SHOW_OPTIONS_YES]: {
            target: "collectionAdditionalOptions",
        },
        [OrderEvents.SHOW_OPTIONS_NO]: {
            target: "collectionWhen",
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    collectionAdditionalOptions: {
        [OrderEvents.OPTIONS_SELECTED]: {
            target: "collectionWhen",
        },
        [OrderEvents.OPTIONS_SKIP]: {
            target: "collectionWhen",
        },
        [OrderEvents.OPTIONS_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Время заказа
    // ════════════════════════════════════════════════════════════════

    collectionWhen: {
        [OrderEvents.WHEN_TIME_OK]: {
            target: "collectionOrderConfirm",
        },
        [OrderEvents.WHEN_NOW]: {
            target: "collectionOrderConfirm",
        },
        [OrderEvents.WHEN_VOTING]: {
            // children запрещает voting — guard не пропустит
            target: "collectionOrderConfirm",
            guard: isNot("children"),
        },
        [OrderEvents.WHEN_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // Подтверждение заказа
    // Финальное состояние — target=undefined означает выход в ride machine
    // (handler сам создаёт ride/voting state и пушит в storage)
    // ════════════════════════════════════════════════════════════════

    collectionOrderConfirm: {
        [OrderEvents.CONFIRM_STANDARD]: {
            // Обычный заказ — финал, переход в ride machine (handler делает сам)
            target: undefined,
        },
        [OrderEvents.CONFIRM_VOTING]: {
            // Voting-заказ — финал
            target: undefined,
        },
        [OrderEvents.CONFIRM_TRIP]: {
            // truck only: trip-режим
            target: undefined,
            guard: is("truck"),
        },
        [OrderEvents.CONFIRM_DECLINE]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    // ════════════════════════════════════════════════════════════════
    // children: сбор времени и детей
    // ════════════════════════════════════════════════════════════════

    children_collectionTime: {
        [OrderEvents.CHILDREN_TIME_OK]: {
            target: "children_collectionChildrenCount",
        },
        [OrderEvents.CHILDREN_TIME_ERROR]: {
            target: undefined,
        },
        [OrderEvents.CANCEL]: {
            target: undefined,
        },
    },

    children_collectionChildrenCount: {
        [OrderEvents.CHILDREN_COUNT_OK]: { target: undefined },
        [OrderEvents.CHILDREN_COUNT_ERROR]: { target: undefined },
        [OrderEvents.CANCEL]: { target: undefined },
    },

    // Точка возврата из childrenProfile machine.
    // Handler вызывает orderFSM.send(ctx, CHILDREN_PROFILE_DONE, orderState)
    // где orderState.state === "collectionHowManyPeople".
    // FSM переводит в collectionShowAdditionalOptions.
    collectionHowManyPeople: {
        [OrderEvents.CHILDREN_PROFILE_DONE]: {
            target: "collectionShowAdditionalOptions",
        },
    },

    // ════════════════════════════════════════════════════════════════
    // children: выбор нянь
    // ════════════════════════════════════════════════════════════════

    children_collectionSelectBabySisterRange: {
        [OrderEvents.BABYSISTER_RANGE_ALL]: {
            target: "children_collectionSelectBabySister",
        },
        [OrderEvents.BABYSISTER_RANGE_DISTRICT]: {
            // TODO: stub, остаёмся пока не реализовано
            target: undefined,
        },
        [OrderEvents.BABYSISTER_RANGE_ERROR]: {
            target: undefined,
        },
    },

    children_collectionSelectBabySister: {
        [OrderEvents.BABYSISTER_SELECTED]: {
            // Финал — handler создаёт ride machine
            target: undefined,
        },
        [OrderEvents.BABYSISTER_ERROR]: {
            target: undefined,
        },
    },
};

// ─── Экспорт singleton ───────────────────────────────────────────────────────

export const orderFSM = new FSM<OrderMachine>("order", transitions);
