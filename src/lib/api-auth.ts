import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/** Returns the userId from the current session, or a 401 response */
export async function getUserId(): Promise<{ userId: string } | { response: NextResponse }> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return { response: NextResponse.json({ error: "Não autorizado" }, { status: 401 }) }
  }
  return { userId: session.user.id }
}

/** Verifies that eventId belongs to userId. Returns the event or a 403/404 response. */
export async function getOwnedEvent(eventId: string, userId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId } })
  if (!event) {
    return { response: NextResponse.json({ error: "Evento não encontrado" }, { status: 404 }) }
  }
  if (event.userId !== userId) {
    return { response: NextResponse.json({ error: "Não autorizado" }, { status: 403 }) }
  }
  return { event }
}
