import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  SUGGESTED_QUESTIONS,
  useConsultantChat,
} from '../../../features/ask-consultant';
import { Button } from '../../../shared/ui/button';
import './ConsultantChat.css';

export function ConsultantChat() {
  const { messages, send, pending, error, maxQuestionLength } =
    useConsultantChat();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const panelId = useId();
  const titleId = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const restoreLauncherFocus = useRef(false);

  useEffect(() => {
    if (open) {
      restoreLauncherFocus.current = true;
      inputRef.current?.focus();
      return;
    }

    if (restoreLauncherFocus.current) {
      launcherRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const list = listRef.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, error, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function submitQuestion(question: string) {
    if (pending) {
      return;
    }

    void send(question);
    setDraft('');
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitQuestion(draft);
  }

  return (
    <div className="consultant-chat">
      <section
        id={panelId}
        className="consultant-chat__panel"
        role="dialog"
        aria-labelledby={titleId}
        aria-busy={pending}
        hidden={!open}
      >
        <header className="consultant-chat__head">
          <div>
            <p className="consultant-chat__kicker">play money · 18+</p>
            <h2 id={titleId}>Консультант</h2>
          </div>
          <button
            type="button"
            className="consultant-chat__close"
            onClick={() => setOpen(false)}
          >
            Закрыть
          </button>
        </header>

        <div
          ref={listRef}
          className="consultant-chat__messages"
          aria-live="polite"
        >
          {messages.map((message) => (
            <p
              key={message.id}
              className={
                message.role === 'user'
                  ? 'consultant-chat__bubble consultant-chat__bubble--user'
                  : 'consultant-chat__bubble consultant-chat__bubble--assistant'
              }
            >
              {message.text}
            </p>
          ))}
        </div>

        {error && (
          <p className="consultant-chat__error" role="alert">
            {error}
          </p>
        )}

        <div className="consultant-chat__suggestions">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              className="consultant-chat__chip"
              disabled={pending}
              onClick={() => submitQuestion(question)}
            >
              {question}
            </button>
          ))}
        </div>

        <form className="consultant-chat__form" onSubmit={onSubmit}>
          <label className="consultant-chat__label" htmlFor={inputId}>
            Ваш вопрос
          </label>
          <div className="consultant-chat__composer">
            <input
              ref={inputRef}
              id={inputId}
              className="consultant-chat__input"
              value={draft}
              maxLength={maxQuestionLength}
              autoComplete="off"
              placeholder="Спросите про правила или демо"
              disabled={pending}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button type="submit" disabled={pending || !draft.trim()}>
              {pending ? 'Ждём ответ' : 'Спросить'}
            </Button>
          </div>
        </form>
      </section>

      <button
        ref={launcherRef}
        type="button"
        className="consultant-chat__launcher"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? 'Скрыть чат' : 'Консультант'}
      </button>
    </div>
  );
}
