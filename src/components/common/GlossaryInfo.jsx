import React from 'react';
import { InfoPopover } from '../ui';
import { GLOSSARY, titled } from '../../utils/glossary';

/**
 * Botón «?» junto a una cifra: nombre y explicación salen del glosario (B6, D7). Va en una fila
 * con `gap-1.5`; el relleno táctil evita que su zona de 44 px pise la etiqueta.
 */
export const GlossaryInfo = ({ id }) => (
    <span className="inline-flex shrink-0 [@media(pointer:coarse)]:pl-[5px]">
        <InfoPopover title={titled(id)} content={GLOSSARY[id].description} label={`Más información sobre ${GLOSSARY[id].name}`} />
    </span>
);
