/**
 * childrenProfileFSM.ts — граф переходов машины сбора профилей детей
 */
import { FSM, TransitionMap } from "./FSM";
import { ChildProfileMachine } from "./machines/childrenProfile";

export const ChildProfileEvents = {
    GENDER_SELECTED:  "GENDER_SELECTED",
    AGE_OK:           "AGE_OK",
    NAME_OK:          "NAME_OK",
    DETAILS_OK:       "DETAILS_OK",
    /** Все профили собраны — возврат в order machine */
    LOOP_DONE:        "LOOP_DONE",
    /** Выбор "сокращённого варианта" ввода */
    SHORTED_OK:       "SHORTED_OK",
    ERROR:            "ERROR",
} as const;

export type ChildProfileEvent = typeof ChildProfileEvents[keyof typeof ChildProfileEvents];

const transitions: TransitionMap<ChildProfileMachine> = {
    collectionShortedVariant: {
        [ChildProfileEvents.SHORTED_OK]: { target: undefined }, // переход в order machine делает handler
    },
    collectionGender: {
        [ChildProfileEvents.GENDER_SELECTED]: { target: "collectionAge" },
        [ChildProfileEvents.ERROR]:           { target: undefined },
    },
    collectionAge: {
        [ChildProfileEvents.AGE_OK]:  { target: "collectionName" },
        [ChildProfileEvents.ERROR]:   { target: undefined },
    },
    collectionName: {
        [ChildProfileEvents.NAME_OK]: { target: "collectionDetails" },
    },
    collectionDetails: {
        [ChildProfileEvents.DETAILS_OK]: { target: undefined }, // зависит от счётчика: loop или done
        [ChildProfileEvents.LOOP_DONE]:  { target: undefined },
    },
};

export const childrenProfileFSM = new FSM<ChildProfileMachine>("childrenProfile", transitions);
