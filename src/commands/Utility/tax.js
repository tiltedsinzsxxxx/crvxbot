import axios from 'axios';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { isBotOwner } from '../../config/bot.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { logger } from '../../utils/logger.js';

const WIRE_API_BASE = 'https://api.wire.mn/v1';
const MAX_AMOUNT_MNT = 1_000_000_000;

function createPaymentCheckRow(intentId, disabled = false, paid = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`wire_tax_check:${intentId}`)
      .setLabel(paid ? 'Төлөгдсөн' : 'Төлбөр шалгах')
      .setEmoji(paid ? '✅' : '💳')
      .setStyle(paid ? ButtonStyle.Success : ButtonStyle.Primary)
      .setDisabled(disabled),
  );
}

function getStaffRoleIds() {
  return String(process.env.CRUXNOIR_STAFF_ROLE_IDS || process.env.DISCORD_STAFF_ROLE_ID || '')
    .split(',')
    .map((roleId) => roleId.trim())
    .filter(Boolean);
}

function isStaff(interaction) {
  if (isBotOwner(interaction.user.id)) return true;
  const allowedRoles = new Set(getStaffRoleIds());
  if (!allowedRoles.size) return false;

  const roles = interaction.member?.roles;
  const roleIds = roles?.cache
    ? [...roles.cache.keys()]
    : Array.isArray(roles)
      ? roles
      : [];
  return roleIds.some((roleId) => allowedRoles.has(String(roleId)));
}

function wireErrorMessage(error) {
  const status = error.response?.status;
  const code = error.response?.data?.error?.code || error.response?.data?.code;
  if (status === 403 || code === 'connector_required' || code === 'settlement_account_required') {
    return 'Wire дээр QPay connector болон хүлээн авах дансаа идэвхжүүлсэн эсэхийг шалгана уу.';
  }
  if (status === 401) return 'Wire API key хүчингүй байна. Hosting дээрх WIRE_API_KEY-г шалгана уу.';
  return 'Wire төлбөрийн нэхэмжлэх үүсгэж чадсангүй. Wire тохиргоо болон холболтоо шалгана уу.';
}

export default {
  data: new SlashCommandBuilder()
    .setName('tax')
    .setDescription('Wire / QPay төлбөрийн QR нэхэмжлэх үүсгэх (staff)')
    .setDMPermission(false)
    .addIntegerOption((option) => option
      .setName('amount')
      .setDescription('Төлөх дүн (MNT)')
      .setMinValue(1)
      .setMaxValue(MAX_AMOUNT_MNT)
      .setRequired(true))
    .addStringOption((option) => option
      .setName('description')
      .setDescription('Нэхэмжлэхийн тайлбар')
      .setMaxLength(100)
      .setRequired(true)),

  async execute(interaction) {
    const inGuild = typeof interaction.inGuild === 'function' ? interaction.inGuild() : Boolean(interaction.guildId);
    if (!inGuild || !isStaff(interaction)) {
      await InteractionHelper.safeReply(interaction, {
        content: 'Энэ командыг зөвхөн staff ашиглана.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const apiKey = process.env.WIRE_API_KEY?.trim();
    if (!apiKey) {
      await InteractionHelper.safeReply(interaction, {
        content: 'WIRE_API_KEY тохиргоо алга. Bot hosting-ийн environment variables дээр нэмнэ үү.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const amount = interaction.options.getInteger('amount', true);
    const description = interaction.options.getString('description', true).trim();
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_AMOUNT_MNT || !description) {
      await InteractionHelper.safeReply(interaction, {
        content: 'Дүн эсвэл тайлбар буруу байна.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const deferred = await InteractionHelper.safeDefer(interaction);
    if (!deferred) return;

    let requestStage = 'create_payment_intent';
    try {
      const headers = {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      };
      const created = await axios.post(`${WIRE_API_BASE}/payment_intents`, {
        amount,
        currency: 'MNT',
        description,
        metadata: {
          source: 'cruxnoir-discord-tax',
          guild_id: interaction.guildId,
          staff_user_id: interaction.user.id,
        },
      }, {
        headers: { ...headers, 'Idempotency-Key': `discord-${interaction.id}-create` },
        timeout: 15_000,
      });

      const intentId = created.data?.id;
      if (!intentId) throw new Error('Wire did not return a payment intent id');

      requestStage = 'confirm_payment_intent';
      const confirmed = await axios.post(
        `${WIRE_API_BASE}/payment_intents/${encodeURIComponent(intentId)}/confirm`,
        {},
        {
          headers: { ...headers, 'Idempotency-Key': `discord-${interaction.id}-confirm` },
          timeout: 15_000,
        },
      );

      requestStage = 'render_payment_response';
      const intent = confirmed.data;
      const action = intent?.next_action;
      if (action?.type === 'qr' && (action.qr?.image_url || action.qr?.text)) {
        const providerQrUrl = action.qr?.image_url;
        let providerQrIsHttps = false;
        try {
          providerQrIsHttps = typeof providerQrUrl === 'string' && new URL(providerQrUrl).protocol === 'https:';
        } catch {
          providerQrIsHttps = false;
        }
        const qrImage = providerQrIsHttps
          ? providerQrUrl
          : action.qr?.text
            ? `https://quickchart.io/qr?size=420&margin=2&text=${encodeURIComponent(action.qr.text)}`
            : null;
        const expiresAt = intent.expires_at
          ? `<t:${intent.expires_at}:F>`
          : 'Wire-ийн default хугацаа (1 цаг)';
        const embed = new EmbedBuilder()
          .setColor(0xE53935)
          .setTitle('CRUXNOIR — Төлбөрийн нэхэмжлэх')
          .setDescription('QR кодыг банкны апп-аараа уншуулж төлнө үү.')
          .addFields(
            { name: 'Дүн', value: `${new Intl.NumberFormat('mn-MN').format(amount)} ₮`, inline: true },
            { name: 'Тайлбар', value: description, inline: true },
            { name: 'Төлөх хугацаа', value: expiresAt, inline: false },
          );
        if (qrImage) embed.setImage(qrImage);
        embed.setFooter({ text: `Wire invoice · ${intentId}` });

        await InteractionHelper.safeEditReply(interaction, { embeds: [embed], components: [createPaymentCheckRow(intentId)] });
        return;
      }

      const redirectUrl = action?.redirect_to_url?.url;
      if (redirectUrl && /^https:\/\//i.test(redirectUrl)) {
        const embed = new EmbedBuilder()
          .setColor(0xE53935)
          .setTitle('CRUXNOIR — Төлбөрийн холбоос')
          .setDescription(`[Төлбөрөө үргэлжлүүлэх](${redirectUrl})`)
          .addFields(
            { name: 'Дүн', value: `${new Intl.NumberFormat('mn-MN').format(amount)} ₮`, inline: true },
            { name: 'Тайлбар', value: description, inline: true },
          )
          .setFooter({ text: `Wire invoice · ${intentId}` });
        await interaction.editReply({ embeds: [embed], components: [createPaymentCheckRow(intentId)] });
        return;
      }

      const actionType = action?.type || 'none';
      logger.error(`Wire /tax created invoice but returned unsupported next_action (${actionType})`, {
        userId: interaction.user?.id,
        guildId: interaction.guildId,
        intentId,
        actionType,
      });
      await InteractionHelper.safeEditReply(interaction, {
        content: `⚠️ Wire дээр нэхэмжлэл үүссэн боловч QR эсвэл төлбөрийн холбоос буцаасангүй. Төлбөр хийгдсэн гэсэн үг биш. Лавлах ID: \`${intentId}\``,
        components: [createPaymentCheckRow(intentId)],
      });
      return;
    } catch (error) {
      const status = error.response?.status ?? null;
      const wireCode = error.response?.data?.error?.code || error.response?.data?.code || null;
      const cause = error.cause || error;
      const networkCauses = Array.isArray(cause.errors) ? cause.errors : Array.isArray(error.errors) ? error.errors : [];
      const networkDetails = [
        error.code && `code=${error.code}`,
        cause !== error && cause.code && `causeCode=${cause.code}`,
        ...networkCauses.map((item) => `${item.code || 'ERR'}:${item.message || 'unknown'}`),
      ].filter(Boolean).join(' | ');
      const wireMessage = error.response?.data?.error?.message || error.response?.data?.message || error.message;
      const reason = `${String(wireMessage).replace(/\s+/g, ' ').slice(0, 160)}${networkDetails ? `; ${networkDetails}` : ''}`.slice(0, 240);
      logger.error(`Wire /tax command failed (stage=${requestStage}, status=${status ?? 'network'}, wireCode=${wireCode || 'none'}, reason=${reason})`, {
        userId: interaction.user?.id,
        guildId: interaction.guildId,
        status,
        wireCode,
        error: error.message,
      });
      const safeMessage = wireErrorMessage(error);
      await InteractionHelper.safeEditReply(interaction, { content: `❌ ${safeMessage}` });
    }
  },
};
