import axios from 'axios';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';

const WIRE_API_BASE = 'https://api.wire.mn/v1';

function paymentCheckRow(intentId, status) {
  const paid = status === 'succeeded';
  const canceled = status === 'canceled';
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`wire_tax_check:${intentId}`)
      .setLabel(paid ? 'Төлөгдсөн' : canceled ? 'Цуцлагдсан' : 'Төлбөр шалгах')
      .setEmoji(paid ? '✅' : canceled ? '⛔' : '💳')
      .setStyle(paid ? ButtonStyle.Success : canceled ? ButtonStyle.Danger : ButtonStyle.Primary)
      .setDisabled(paid || canceled),
  );
}

function statusLabel(status) {
  if (status === 'succeeded') return '✅ Төлөгдсөн';
  if (status === 'canceled') return '⛔ Цуцлагдсан';
  if (status === 'processing') return '⏳ Төлбөр боловсруулагдаж байна';
  if (status === 'requires_action') return '⏳ Төлбөр хүлээгдэж байна';
  if (status === 'requires_payment_method') return '⏳ Төлбөр хийгдээгүй байна';
  return `⏳ Одоогийн төлөв: ${status || 'тодорхойгүй'}`;
}

export default {
  name: 'wire_tax_check',

  async execute(interaction, client, args = []) {
    const intentId = args[0];
    if (!intentId || !/^pi_[a-zA-Z0-9]+$/.test(intentId)) {
      await interaction.reply({
        content: 'Нэхэмжлэлийн дугаар буруу байна.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const apiKey = process.env.WIRE_API_KEY?.trim();
    if (!apiKey) {
      await interaction.reply({
        content: 'Wire тохиргоо олдсонгүй. Staff-д мэдэгдэнэ үү.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const { data: intent } = await axios.get(
        `${WIRE_API_BASE}/payment_intents/${encodeURIComponent(intentId)}`,
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          timeout: 10_000,
        },
      );

      const label = statusLabel(intent?.status);
      if (intent?.status === 'succeeded' || intent?.status === 'canceled') {
        const sourceEmbed = interaction.message.embeds?.[0];
        const embed = sourceEmbed ? EmbedBuilder.from(sourceEmbed) : new EmbedBuilder()
          .setColor(intent.status === 'succeeded' ? 0x2ECC71 : 0xE74C3C)
          .setTitle('CRUXNOIR — Төлбөрийн нэхэмжлэх');
        const fields = (sourceEmbed?.fields || [])
          .filter((field) => field.name !== 'Төлөв')
          .map((field) => ({ name: field.name, value: field.value, inline: field.inline }));
        fields.push({ name: 'Төлөв', value: label, inline: false });
        embed.setFields(fields);

        await interaction.message.edit({
          embeds: [embed],
          components: [paymentCheckRow(intentId, intent.status)],
        });
      }

      await interaction.editReply({ content: label });
    } catch (error) {
      const status = error.response?.status;
      await interaction.editReply({
        content: status === 404
          ? 'Энэ нэхэмжлэл Wire дээр олдсонгүй.'
          : 'Wire-ээс төлбөрийн төлөв авч чадсангүй. Түр хүлээгээд дахин шалгана уу.',
      }).catch(() => {});
    }
  },
};
