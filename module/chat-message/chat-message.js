import { actorInlineRollAction } from "../actions/actor-inline-roll-action.js";
import { actorRollScarsAction } from "../actions/actor-roll-scars-action.js";
import { actorSaveAction } from "../actions/actor-save-action.js";

/**
 * @extends {ChatMessage}
 */
export class MBChatMessage extends ChatMessage {
  /** @override */
  async renderHTML() {
    const html = await super.renderHTML();
    if (this.flags.systemMessage) {
      if (this.flags.cssClasses.value) {
        html.classList.add(...this.flags.cssClasses.value);
      }

      const actor = ChatMessage.getSpeakerActor(this.speaker);

      html.querySelectorAll("div.outcome-roll").forEach(el => {
          el.addEventListener("click", event => this.#onDiceClick(event));
      });

      if (actor?.sheet?.isEditable) {
        html.querySelectorAll("a.inline-roll").forEach(el => {
          el.addEventListener("click", event => this.#onInlineRollClick(event));
        });

        html.querySelectorAll("button.chat-message-button").forEach(el => {
          el.addEventListener("click", event => this.#onButtonClick(event));
        });

      } else {
        html.querySelectorAll("a.inline-roll").forEach(el => el.setAttribute("disabled", "true"));
        html.querySelectorAll("button.chat-message-button").forEach(el => el.setAttribute("disabled", "true"));
      }
    }
    return html;
  }

  async #onInlineRollClick(event) {
    event.preventDefault();
    event.stopPropagation();

    const actor = ChatMessage.getSpeakerActor(this.speaker);

    return (actor?.sheet?.isEditable) ? actorInlineRollAction(actor, this.#getOnlineRollData(event)) : null;
  }


  /**
   * 
   * @param {*} target is an html outcome-roll div element
   * this function cycles between the outcome-roll states: "Default (none) -> used-gambit -> Boost -> Damage -> Default (none)"
   */
  async #cycleDiceStyleState(target){
    if(target.classList.contains("used-gambit")){
      target.classList.remove("used-gambit");
      target.classList.add("boost-gambit");
    }
    else if(target.classList.contains("boost-gambit")){
      target.classList.remove("boost-gambit");
      target.classList.add("damage");
    }
    else if(target.classList.contains("damage")){
      target.classList.remove("damage");
    }
    else { //default (none) state
      target.classList.add("used-gambit");
    }

    //TERRIBLE CODE BUT I DON'T WANT TO REFACTOR CODE THAT AIN'T MINE
    //basically just updates the server side message using html from client:
    const content = target.closest("form.grid")?.outerHTML;
    this.update({ content });
  }

  async #onDiceClick(event) {
    this.#cycleDiceStyleState(event.target);
  }

  async #onButtonClick(event) {
    event.preventDefault();

    const actor = ChatMessage.getSpeakerActor(this.speaker);

    return (actor?.sheet?.isEditable) ? this.#handleButtons(actor, event.currentTarget) : null;
  }

  #getEventData(event, data) {
    return event.target.closest(`[data-${data}]`)?.dataset[data];
  }

  /**
 * @private
 *
 * @param {MouseEvent} event
 */
  #getOnlineRollData(event) {
    return {
      formula: this.#getEventData(event, "formula"),
      flavor: this.#getEventData(event, "flavor"),
      source: this.#getEventData(event, "source"),
      applyFatigue: this.#getEventData(event, "fatigue")
    };
  }

  async #handleButtons(actor, button) {
    const action = $(button).data("action");
    switch (true) {
      case action === "roll-scar":
        return actorRollScarsAction(actor);
      case action === "focus":
        return actorSaveAction(actor, { virtue: "clarity", applyFatigue: true });
      case action === "smite":
        return actorSaveAction(actor, { virtue: "vigour", applyFatigue: true });
    }
  }
}
