export interface Room {
  name: string;
  width: number;
  height: number;
  /** One string per row: '#' is floor, '.' is outside the ship. */
  shape: string[];
}

export const FIRST_ROOM: Room = {
  name: 'Salle carrée',
  width: 8,
  height: 8,
  shape: ['########', '########', '########', '########', '########', '########', '########', '########'],
};
