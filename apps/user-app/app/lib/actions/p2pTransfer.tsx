"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "../auth";
import { PrismaClient } from "@repo/db/client";

const client = new PrismaClient();

// TODO : whenever user putting some amount in card to transfer to other user he is forced to put (amount/100) please correct it is bad user experience

export async function p2pTransfer(to: string, amount: number) {
  //   console.log(to);
  //   console.log(amount);

  const session = await getServerSession(authOptions);
  const from = session?.user?.id;

  //   console.log(from);

  if (!from) {
    return {
      message: "Error while sending",
    };
  }

  const toUser = await client.user.findFirst({
    where: {
      number: to,
    },
  });

  //   console.log(toUser);

  if (!toUser) {
    return {
      message: "user not found",
    };
  }

  await client.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT * FROM "Balance" WHERE "userId" = ${Number(from)} FOR UPDATE`;

    const fromBalance = await tx.balance.findUnique({
      where: { userId: Number(from) },
    });

    if (!fromBalance || fromBalance.amount < amount) {
      throw new Error("insufficient funds");
      //   console.log("insufficient funds");
    }

    await tx.balance.update({
      where: { userId: Number(from) },
      data: { amount: { decrement: amount } },
    });

    await tx.balance.update({
      where: { userId: toUser.id },
      data: { amount: { increment: amount } },
    });

    // await tx.p2pTransfer.create({
    //   data: {
    //       fromUserId: Number(from),
    //       toUserId: toUser.id,
    //       amount,
    //       timestamp: new Date()
    //   }
    // })
  });
}
