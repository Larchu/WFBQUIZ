import { useState } from 'react';
import { X } from 'lucide-react';
import type { Lang, Player, PlayerRole, Team } from '../shared/types';
import {
  CAMINO_ROUTES,
  GUEST_ORIGIN_LOCAL,
  GUEST_ORIGIN_VISITOR,
  TEAM_COLOR_PRESETS,
  TEAM_EMBLEM_PRESETS,
} from '../shared/types';

interface ModalCopy {
  createTeam: string;
  editTeam: string;
  teamName: string;
  teamNameError: string;
  color: string;
  emblem: string;
  score: string;
  lockedTeam: string;
  lockedTeamHint: string;
  createPlayer: string;
  editPlayer: string;
  nickname: string;
  nicknameError: string;
  role: string;
  roleTeam: string;
  roleSolo: string;
  roleSpectator: string;
  team: string;
  unassigned: string;
  country: string;
  origin: string;
  originNone: string;
  originLocal: string;
  originVisitor: string;
  save: string;
  create: string;
  cancel: string;
  close: string;
}

const MODAL_COPY: Record<Lang, ModalCopy> = {
  de: {
    createTeam: 'Neues Team anlegen',
    editTeam: 'Team bearbeiten',
    teamName: 'Teamname',
    teamNameError: 'Bitte mindestens 2 Zeichen eingeben.',
    color: 'Teamfarbe',
    emblem: 'Symbol',
    score: 'Punktestand',
    lockedTeam: 'Team für neue Beitritte sperren',
    lockedTeamHint: 'Gäste können diesem Team nicht selbst beitreten.',
    createPlayer: 'Spieler manuell anlegen',
    editPlayer: 'Spieler bearbeiten',
    nickname: 'Name / Tisch',
    nicknameError: 'Bitte einen gültigen Namen (mind. 2 Zeichen) eingeben.',
    role: 'Rolle',
    roleTeam: 'Team-Spieler',
    roleSolo: 'Solo (Jeder gegen Jeden)',
    roleSpectator: 'Zuschauer / Publikum',
    team: 'Team-Zuordnung',
    unassigned: 'Warteschlange (ohne Team)',
    country: 'Land / Stadt (optional)',
    origin: 'Herkunft / Camino (optional)',
    originNone: 'Keine Angabe',
    originLocal: 'Einheimisch / Stammgast',
    originVisitor: 'Zu Besuch in Fisterra',
    save: 'Speichern',
    create: 'Anlegen',
    cancel: 'Abbrechen',
    close: 'Schließen',
  },
  en: {
    createTeam: 'Create new team',
    editTeam: 'Edit team',
    teamName: 'Team name',
    teamNameError: 'Please enter at least 2 characters.',
    color: 'Team color',
    emblem: 'Emblem',
    score: 'Score',
    lockedTeam: 'Lock team against self-join',
    lockedTeamHint: 'Guests cannot assign themselves to this team.',
    createPlayer: 'Add player manually',
    editPlayer: 'Edit player',
    nickname: 'Nickname / Table',
    nicknameError: 'Please enter a valid name (at least 2 characters).',
    role: 'Role',
    roleTeam: 'Team player',
    roleSolo: 'Solo (Free-for-All)',
    roleSpectator: 'Spectator / Audience',
    team: 'Assigned team',
    unassigned: 'Waiting queue (unassigned)',
    country: 'Country / City (optional)',
    origin: 'Origin / Camino (optional)',
    originNone: 'Not specified',
    originLocal: 'Local / Regular',
    originVisitor: 'Visiting Fisterra',
    save: 'Save',
    create: 'Create',
    cancel: 'Cancel',
    close: 'Close',
  },
  es: {
    createTeam: 'Crear nuevo equipo',
    editTeam: 'Editar equipo',
    teamName: 'Nombre del equipo',
    teamNameError: 'Introduce al menos 2 caracteres.',
    color: 'Color del equipo',
    emblem: 'Símbolo',
    score: 'Puntuación',
    lockedTeam: 'Bloquear equipo para nuevos registros',
    lockedTeamHint: 'Los invitados no podrán unirse solos a este equipo.',
    createPlayer: 'Añadir jugador manualmente',
    editPlayer: 'Editar jugador',
    nickname: 'Nombre / Mesa',
    nicknameError: 'Introduce un nombre válido (mínimo 2 caracteres).',
    role: 'Rol',
    roleTeam: 'Jugador de equipo',
    roleSolo: 'Individual (Todos contra todos)',
    roleSpectator: 'Espectador / Público',
    team: 'Equipo asignado',
    unassigned: 'Lista de espera (sin equipo)',
    country: 'País / Ciudad (opcional)',
    origin: 'Origen / Camino (opcional)',
    originNone: 'Sin especificar',
    originLocal: 'Local / Habitual',
    originVisitor: 'De visita en Fisterra',
    save: 'Guardar',
    create: 'Crear',
    cancel: 'Cancelar',
    close: 'Cerrar',
  },
};

export interface TeamDraft {
  name: string;
  color: string;
  emblem: string;
  score: number;
  locked: boolean;
}

interface TeamFormModalProps {
  lang: Lang;
  team: Team | null; // null = create mode
  defaultIndex?: number;
  onClose: () => void;
  onSubmit: (draft: TeamDraft) => void;
}

export function TeamFormModal({
  lang,
  team,
  defaultIndex = 0,
  onClose,
  onSubmit,
}: TeamFormModalProps) {
  const c = MODAL_COPY[lang];
  const [name, setName] = useState(team?.name ?? '');
  const [color, setColor] = useState<string>(
    team?.color ?? TEAM_COLOR_PRESETS[defaultIndex % TEAM_COLOR_PRESETS.length]
  );
  const [emblem, setEmblem] = useState<string>(
    team?.emblem ?? TEAM_EMBLEM_PRESETS[defaultIndex % TEAM_EMBLEM_PRESETS.length]
  );
  const [score, setScore] = useState<number>(team?.score ?? 0);
  const [locked, setLocked] = useState<boolean>(team?.locked ?? false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError(c.teamNameError);
      return;
    }
    onSubmit({
      name: cleaned.slice(0, 28),
      color,
      emblem: emblem.trim().slice(0, 4) || TEAM_EMBLEM_PRESETS[0],
      score: Math.max(0, Math.min(10000000, Math.round(Number(score) || 0))),
      locked,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-warm-strong bg-[#0F1E33] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 id="team-modal-title" className="font-display text-base font-bold text-[#F7F3EB]">
            {team ? c.editTeam : c.createTeam}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="rounded-lg border border-warm bg-[#162A45] p-1.5 text-[#9FB1C8] hover:text-[#F7F3EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <label htmlFor="team-modal-name" className="block text-xs font-semibold text-[#9FB1C8]">
            {c.teamName}
          </label>
          <input
            id="team-modal-name"
            type="text"
            autoFocus
            maxLength={28}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="Costa da Morte"
            className="mt-1 w-full min-h-[40px] rounded-xl border border-warm bg-[#162A45] px-3 text-sm text-[#F7F3EB]"
          />
          {error && (
            <p role="alert" className="mt-1 text-xs font-medium text-[#E85D3F]">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-semibold text-[#9FB1C8]">{c.color}</span>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {TEAM_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-label={`${c.color} ${preset}`}
                  onClick={() => setColor(preset)}
                  className={`h-6 w-6 rounded-md border transition ${
                    color.toUpperCase() === preset.toUpperCase()
                      ? 'border-white scale-110 ring-2 ring-[#F5A524]/60'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: preset }}
                />
              ))}
              <input
                type="color"
                aria-label={c.color}
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-6 w-7 cursor-pointer rounded border border-warm bg-transparent p-0"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9FB1C8]">{c.emblem}</span>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {TEAM_EMBLEM_PRESETS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setEmblem(sym)}
                  aria-label={`${c.emblem} ${sym}`}
                  className={`h-7 w-7 rounded-md border text-sm font-bold transition ${
                    emblem === sym
                      ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F5A524]'
                      : 'border-warm bg-[#162A45] text-[#F7F3EB] hover:border-warm-strong'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="team-modal-score" className="block text-xs font-semibold text-[#9FB1C8]">
            {c.score}
          </label>
          <input
            id="team-modal-score"
            type="number"
            min={0}
            max={10000000}
            step={50}
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-sm text-[#F7F3EB]"
          />
        </div>

        {team && (
          <label className="flex items-start gap-2.5 rounded-xl border border-warm bg-[#0A1627] p-3 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={locked}
              onChange={(e) => setLocked(e.target.checked)}
              className="mt-0.5 accent-[#F5A524]"
            />
            <span>
              <strong className="block text-[#F7F3EB]">{c.lockedTeam}</strong>
              <span className="text-[#9FB1C8]">{c.lockedTeamHint}</span>
            </span>
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-warm pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
          >
            {c.cancel}
          </button>
          <button
            type="submit"
            className="min-h-[38px] rounded-lg bg-[#F5A524] px-5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
          >
            {team ? c.save : c.create}
          </button>
        </div>
      </form>
    </div>
  );
}

export interface PlayerDraft {
  nickname: string;
  role: PlayerRole;
  teamId: string | null;
  score: number;
  avatarColor: string;
  country: string;
  caminoRoute: string;
}

interface PlayerFormModalProps {
  lang: Lang;
  player: Player | null; // null = create mode
  teams: Team[];
  defaultTeamId?: string | null;
  defaultIndex?: number;
  onClose: () => void;
  onSubmit: (draft: PlayerDraft) => void;
}

export function PlayerFormModal({
  lang,
  player,
  teams,
  defaultTeamId = null,
  defaultIndex = 0,
  onClose,
  onSubmit,
}: PlayerFormModalProps) {
  const c = MODAL_COPY[lang];
  const [nickname, setNickname] = useState(player?.nickname ?? '');
  const [role, setRole] = useState<PlayerRole>(player?.role ?? 'TEAM_PLAYER');
  const [teamId, setTeamId] = useState<string>(
    player?.teamId ?? defaultTeamId ?? (teams[0]?.id ?? '')
  );
  const [score, setScore] = useState<number>(player?.score ?? 0);
  const [avatarColor, setAvatarColor] = useState<string>(
    player?.avatarColor ?? TEAM_COLOR_PRESETS[defaultIndex % TEAM_COLOR_PRESETS.length]
  );
  const [country, setCountry] = useState<string>(player?.country ?? '');
  const [caminoRoute, setCaminoRoute] = useState<string>(player?.caminoRoute ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickname.trim();
    if (cleaned.length < 2) {
      setError(c.nicknameError);
      return;
    }
    onSubmit({
      nickname: cleaned.slice(0, 24),
      role,
      teamId: role === 'TEAM_PLAYER' ? teamId || null : null,
      score: Math.max(0, Math.min(10000000, Math.round(Number(score) || 0))),
      avatarColor,
      country: country.trim().slice(0, 32),
      caminoRoute: caminoRoute.trim().slice(0, 48),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-warm-strong bg-[#0F1E33] p-5 space-y-3.5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 id="player-modal-title" className="font-display text-base font-bold text-[#F7F3EB]">
            {player ? c.editPlayer : c.createPlayer}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.close}
            className="rounded-lg border border-warm bg-[#162A45] p-1.5 text-[#9FB1C8] hover:text-[#F7F3EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <label htmlFor="player-modal-nick" className="block text-xs font-semibold text-[#9FB1C8]">
            {c.nickname}
          </label>
          <input
            id="player-modal-nick"
            type="text"
            autoFocus
            maxLength={24}
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              setError(null);
            }}
            placeholder="Carlos · T7"
            className="mt-1 w-full min-h-[40px] rounded-xl border border-warm bg-[#162A45] px-3 text-sm text-[#F7F3EB]"
          />
          {error && (
            <p role="alert" className="mt-1 text-xs font-medium text-[#E85D3F]">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="player-modal-role" className="block text-xs font-semibold text-[#9FB1C8]">
              {c.role}
            </label>
            <select
              id="player-modal-role"
              value={role}
              onChange={(e) => setRole(e.target.value as PlayerRole)}
              className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
            >
              <option value="TEAM_PLAYER">{c.roleTeam}</option>
              <option value="SOLO_PLAYER">{c.roleSolo}</option>
              <option value="SPECTATOR">{c.roleSpectator}</option>
            </select>
          </div>

          <div>
            <label htmlFor="player-modal-score" className="block text-xs font-semibold text-[#9FB1C8]">
              {c.score}
            </label>
            <input
              id="player-modal-score"
              type="number"
              min={0}
              max={10000000}
              step={50}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-sm text-[#F7F3EB]"
            />
          </div>
        </div>

        {role === 'TEAM_PLAYER' && (
          <div>
            <label htmlFor="player-modal-team" className="block text-xs font-semibold text-[#9FB1C8]">
              {c.team}
            </label>
            <select
              id="player-modal-team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
            >
              <option value="">{c.unassigned}</option>
              {teams.map((tm) => (
                <option key={tm.id} value={tm.id}>
                  {tm.emblem} {tm.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <span className="block text-xs font-semibold text-[#9FB1C8]">{c.color}</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {TEAM_COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`${c.color} ${preset}`}
                onClick={() => setAvatarColor(preset)}
                className={`h-6 w-6 rounded-full border transition ${
                  avatarColor.toUpperCase() === preset.toUpperCase()
                    ? 'border-white scale-110 ring-2 ring-[#F5A524]/60'
                    : 'border-white/20 hover:scale-105'
                }`}
                style={{ backgroundColor: preset }}
              />
            ))}
            <input
              type="color"
              aria-label={c.color}
              value={avatarColor}
              onChange={(e) => setAvatarColor(e.target.value)}
              className="h-6 w-7 cursor-pointer rounded border border-warm bg-transparent p-0"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="player-modal-country"
              className="block text-xs font-semibold text-[#9FB1C8]"
            >
              {c.country}
            </label>
            <input
              id="player-modal-country"
              type="text"
              maxLength={32}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="ES / Madrid"
              className="mt-1 w-full min-h-[36px] rounded-xl border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
            />
          </div>
          <div>
            <label
              htmlFor="player-modal-origin"
              className="block text-xs font-semibold text-[#9FB1C8]"
            >
              {c.origin}
            </label>
            <select
              id="player-modal-origin"
              value={caminoRoute}
              onChange={(e) => setCaminoRoute(e.target.value)}
              className="mt-1 w-full min-h-[36px] rounded-xl border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
            >
              <option value="">{c.originNone}</option>
              <option value={GUEST_ORIGIN_LOCAL}>{c.originLocal}</option>
              <option value={GUEST_ORIGIN_VISITOR}>{c.originVisitor}</option>
              {CAMINO_ROUTES.map((route) => (
                <option key={route} value={route}>
                  {route}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-warm pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
          >
            {c.cancel}
          </button>
          <button
            type="submit"
            className="min-h-[38px] rounded-lg bg-[#F5A524] px-5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
          >
            {player ? c.save : c.create}
          </button>
        </div>
      </form>
    </div>
  );
}
