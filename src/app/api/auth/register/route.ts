import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json()

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios" }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "A senha deve ter no mínimo 6 caracteres" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) {
      return NextResponse.json({ error: "E-mail já cadastrado" }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase(), passwordHash, approved: false },
    })

    return NextResponse.json(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        message: "Conta criada com sucesso. Aguarde aprovação de um administrador para acessar a plataforma.",
      },
      { status: 201 }
    )
  } catch {
    return NextResponse.json({ error: "Falha ao criar conta" }, { status: 500 })
  }
}
