import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../components/Icon';
import { s } from '../components/styles';
import { type Project, readSavedProjects } from '../lib/projects';
import { projectsOptions, queryClient } from '../lib/queries';

export default function ProjectEditor({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    if (!name) {
      setError('Give your project a name.');
      return;
    }
    const project: Project = {
      id: `local-${crypto.randomUUID()}`,
      name,
      description: String(data.get('description') ?? '').trim() || 'Something good starts here',
      team: String(data.get('team')),
      status: 'Planning',
      progress: 0,
      due: String(data.get('due')),
      owner: 'Alex Morgan',
      color: 1,
    };
    try {
      localStorage.setItem(
        'velocity:projects:v1',
        JSON.stringify([project, ...readSavedProjects()]),
      );
      queryClient.setQueryData(projectsOptions.queryKey, (previous) => [
        project,
        ...(previous ?? []),
      ]);
      onSaved(name);
    } catch {
      setError('This device could not save the project. Free up browser storage and try again.');
    }
  }
  return createPortal(
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-labelledby="editor-title"
      {...stylex.props(s.modal)}
    >
      <div {...stylex.props(s.sectionHeading)}>
        <h2 id="editor-title" {...stylex.props(s.title)}>
          Start something good.
        </h2>
        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          {...stylex.props(s.textButton)}
        >
          <Icon name="close" />
        </button>
      </div>
      <p {...stylex.props(s.prose)}>A new project, a little momentum. Saved on this device.</p>
      <form onSubmit={save} {...stylex.props(s.form)}>
        <label {...stylex.props(s.field)}>
          Project name
          <input
            name="name"
            required
            maxLength={80}
            placeholder="What's the next big idea?"
            {...stylex.props(s.fieldInput)}
          />
        </label>
        <label {...stylex.props(s.field)}>
          Description
          <textarea
            name="description"
            rows={3}
            maxLength={180}
            placeholder="A sentence to set the direction"
            {...stylex.props(s.fieldInput)}
          />
        </label>
        <label {...stylex.props(s.field)}>
          Team
          <select name="team" {...stylex.props(s.fieldInput)}>
            {['Design', 'Engineering', 'Marketing', 'Product', 'Operations'].map((team) => (
              <option key={team}>{team}</option>
            ))}
          </select>
        </label>
        <label {...stylex.props(s.field)}>
          Due date
          <input
            type="date"
            name="due"
            defaultValue="2026-12-18"
            required
            {...stylex.props(s.fieldInput)}
          />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" {...stylex.props(s.button, s.primary)}>
          Create project
          <Icon name="arrow" size={16} />
        </button>
      </form>
    </dialog>,
    document.body,
  );
}
