import type { ReactNode, SVGProps } from "react";

/**
 * Iconos propios de la app: un solo color (currentColor), trazo de 1.75 sobre una grilla de 24
 * y la Poké Ball como forma base.
 */
export type GameIconProps = SVGProps<SVGSVGElement>;
export type GameIcon = (props: GameIconProps) => ReactNode;

function Icon({ children, ...props }: GameIconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            {...props}
        >
            {children}
        </svg>
    );
}

const dot = { fill: "currentColor", stroke: "none" } as const;

/** Inicio: una base con la ball adentro. */
export const HomeIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <circle cx="12" cy="14" r="2.5" />
    </Icon>
);

/** Equipo nuevo: ball con un más. */
export const NewTeamIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M19.6 10a8 8 0 1 0-9.6 9.8" />
        <path d="M4 12h5M15 12h1" />
        <circle cx="12" cy="12" r="3" />
        <path d="M17.5 14v7M14 17.5h7" />
    </Icon>
);

/** Equipos guardados: tres balls apiladas. */
export const TeamsIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="7" r="4" />
        <circle cx="7" cy="16" r="4" />
        <circle cx="17" cy="16" r="4" />
        <circle cx="12" cy="7" r="1" {...dot} />
        <circle cx="7" cy="16" r="1" {...dot} />
        <circle cx="17" cy="16" r="1" {...dot} />
    </Icon>
);

export const MenuIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M9 7h11M9 12h11M9 17h11" />
        <circle cx="4.5" cy="7" r="1.25" {...dot} />
        <circle cx="4.5" cy="12" r="1.25" {...dot} />
        <circle cx="4.5" cy="17" r="1.25" {...dot} />
    </Icon>
);

/** Análisis: el radar de estadísticas. */
export const StatsIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z" />
        <path d="M12 8l4 2.5-1 5-5 1-2-5z" />
    </Icon>
);

/** Cuándo entra: flecha hacia la ball. */
export const EntryIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="16" cy="12" r="5" />
        <circle cx="16" cy="12" r="1.25" {...dot} />
        <path d="M3 12h8M8 9l3 3-3 3" />
    </Icon>
);

/** Cuidar: ball entre corchetes. */
export const KeepIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M6 4H4v16h2M18 4h2v16h-2" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1.25" {...dot} />
    </Icon>
);

/** Evitar: ball tachada. */
export const AvoidIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m6 6 12 12" />
    </Icon>
);

/** Decidir: camino que se bifurca. */
export const DecideIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M12 21v-7L5 7M12 14l7-7" />
        <path d="M5 12V7h5M14 7h5v5" />
    </Icon>
);

/** Aliados: dos balls juntas. */
export const AllyIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="8.5" cy="12" r="5.5" />
        <circle cx="15.5" cy="12" r="5.5" />
    </Icon>
);

/** Amenazas: zarpazo. */
export const ThreatIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M8 4 4 17M14 4l-4 16M20 7l-4 13" />
    </Icon>
);

export const SpeedIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="16" cy="12" r="5" />
        <path d="M3 8h6M2 12h6M3 16h6" />
    </Icon>
);

export const WinIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M5 21V4h13l-3 4.5 3 4.5H5" />
    </Icon>
);

/** Hazards: púas en el suelo. */
export const HazardIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M3 19 7 9l3 7 3-11 3 11 2-5 3 8z" />
    </Icon>
);

/** Removal: giro rápido. */
export const RemovalIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="M20 12a8 8 0 1 1-8-8 6 6 0 1 1-6 6 4 4 0 1 1 6 3.5" />
    </Icon>
);

export const GuideIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="6" r="2.5" />
        <path d="M8.5 18H16a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7.5" />
    </Icon>
);

/** Ataque físico: impacto. */
export const PhysicalIcon: GameIcon = (props) => (
    <Icon {...props}>
        <path d="m12 2 2.4 6 5.6-2-2.6 5.6L22 14l-6 1.6 1 6.4-5-4.4L7 22l1-6.4L2 14l4.6-2.4L4 6l5.6 2z" />
    </Icon>
);

/** Ataque especial: ondas. */
export const SpecialIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" {...dot} />
    </Icon>
);

/** Movimiento de estado. */
export const StatusIcon: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9" />
    </Icon>
);

/** Objeto equipado: baya. */
export const ItemGlyph: GameIcon = (props) => (
    <Icon {...props}>
        <circle cx="12" cy="14" r="7" />
        <path d="M12 7c0-3 2-4 5-4 0 3-2 4-5 4z" />
    </Icon>
);
