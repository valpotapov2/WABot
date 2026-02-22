/**
 * FSM.ts — универсальный движок конечного автомата
 *
 * Концепция:
 *  - Граф переходов описывается отдельно (см. orderFSM.ts)
 *  - Handler-файлы только посылают СОБЫТИЯ через fsm.send(ctx, "EVENT_NAME")
 *  - FSM сам вычисляет следующее состояние и сохраняет его в storage
 */

import { Context } from "../types/Context";
import { StateMachine } from "./types";

// ─── Типы ────────────────────────────────────────────────────────────────────

/** Функция-guard: может запретить переход, вернув false */
export type Guard<TState extends StateMachine> = (
    ctx: Context,
    state: TState,
    event: string,
) => boolean | Promise<boolean>;

/** Функция-action: side-effect при переходе (отправка сообщения, логирование...) */
export type Action<TState extends StateMachine> = (
    ctx: Context,
    state: TState,
    event: string,
) => void | Promise<void>;

/** Описание одного перехода */
export interface Transition<TState extends StateMachine> {
    /** Целевое состояние. Если не задано — остаётся в текущем (для error-переходов) */
    target?: TState["state"];
    /** Guard: если вернул false — переход не выполняется */
    guard?: Guard<TState>;
    /** Actions, выполняемые при переходе */
    actions?: Action<TState>[];
}

/**
 * Граф переходов:
 *   { "ОТ_СОСТОЯНИЯ": { "СОБЫТИЕ": Transition } }
 */
export type TransitionMap<TState extends StateMachine> = {
    [fromState: string]: {
        [event: string]: Transition<TState>;
    };
};

/** Результат вызова fsm.send() */
export interface SendResult {
    /** Было ли выполнено хотя бы одно совпадение */
    handled: boolean;
    /** Предыдущее состояние */
    from: string;
    /** Новое состояние (или то же, если target не задан) */
    to: string;
}

// ─── FSM класс ───────────────────────────────────────────────────────────────

export class FSM<TState extends StateMachine> {
    private readonly transitions: TransitionMap<TState>;
    private readonly machineName: string;

    constructor(machineName: string, transitions: TransitionMap<TState>) {
        this.machineName = machineName;
        this.transitions = transitions;
    }

    /**
     * Послать событие в машину состояний.
     *
     * Алгоритм:
     * 1. Читает текущее состояние из ctx.storage
     * 2. Ищет переход [currentState][event]
     * 3. Проверяет guard
     * 4. Выполняет actions
     * 5. Обновляет state.state и сохраняет в storage
     */
    async send(
        ctx: Context,
        event: string,
        stateOverride?: TState,
    ): Promise<SendResult> {
        const state: TState =
            stateOverride ?? (await ctx.storage.pull(ctx.userID));

        if (!state) {
            ctx.logger.error(
                `[FSM:${this.machineName}] send(${event}): no state in storage for ${ctx.userID}`,
            );
            return { handled: false, from: "unknown", to: "unknown" };
        }

        const fromState = state.state;
        const stateTransitions = this.transitions[fromState];

        if (!stateTransitions) {
            ctx.logger.warn(
                `[FSM:${this.machineName}] No transitions defined for state "${fromState}"`,
            );
            return { handled: false, from: fromState, to: fromState };
        }

        const transition = stateTransitions[event];

        if (!transition) {
            ctx.logger.warn(
                `[FSM:${this.machineName}] No transition "${event}" from state "${fromState}"`,
            );
            return { handled: false, from: fromState, to: fromState };
        }

        // Guard check
        if (transition.guard) {
            const allowed = await transition.guard(ctx, state, event);
            if (!allowed) {
                ctx.logger.info(
                    `[FSM:${this.machineName}] Guard blocked transition "${event}" from "${fromState}"`,
                );
                return { handled: false, from: fromState, to: fromState };
            }
        }

        // Apply target
        const toState = transition.target ?? fromState;
        state.state = toState;

        // Run actions
        if (transition.actions) {
            for (const action of transition.actions) {
                await action(ctx, state, event);
            }
        }

        // Persist
        await ctx.storage.push(ctx.userID, state);

        ctx.logger.info(
            `[FSM:${this.machineName}] ${fromState} --[${event}]--> ${toState}`,
        );

        return { handled: true, from: fromState, to: toState };
    }

    /**
     * Проверить, разрешён ли переход из текущего состояния по событию
     * (без его выполнения)
     */
    async canSend(ctx: Context, event: string): Promise<boolean> {
        const state: TState = await ctx.storage.pull(ctx.userID);
        if (!state) return false;

        const transition = this.transitions[state.state]?.[event];
        if (!transition) return false;
        if (!transition.guard) return true;

        return transition.guard(ctx, state, event);
    }

    /**
     * Список доступных событий из текущего состояния
     */
    async availableEvents(ctx: Context): Promise<string[]> {
        const state: TState = await ctx.storage.pull(ctx.userID);
        if (!state) return [];
        return Object.keys(this.transitions[state.state] ?? {});
    }
}
