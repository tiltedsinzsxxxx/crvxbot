import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildConfig, patchGuildConfig } from '../../services/config/guildConfig.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';

export default {
  data: new SlashCommandBuilder()
    .setName('linkfilter')
    .setDescription('Зөвшөөрөгдсөн role болон домэйнтэй link-ийг л нэвтрүүлнэ')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((subcommand) => subcommand.setName('enable').setDescription('Link filter-ийг асаана'))
    .addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Link filter-ийг унтраана'))
    .addSubcommand((subcommand) => subcommand.setName('list').setDescription('Зөвшөөрсөн role, домэйныг харуулна'))
    .addSubcommand((subcommand) => subcommand
      .setName('role-add')
      .setDescription('Link тавих эрхтэй role нэмнэ')
      .addRoleOption((option) => option.setName('role').setDescription('Зөвшөөрөх role').setRequired(true)))
    .addSubcommand((subcommand) => subcommand
      .setName('role-remove')
      .setDescription('Link тавих эрхтэй role-ийг хасна')
      .addRoleOption((option) => option.setName('role').setDescription('Хасах role').setRequired(true)))
    .addSubcommand((subcommand) => subcommand
      .setName('domain-add')
      .setDescription('Зөвшөөрөх домэйн нэмнэ')
      .addStringOption((option) => option.setName('domain').setDescription('Жишээ: cruxnoir.xyz').setRequired(true)))
    .addSubcommand((subcommand) => subcommand
      .setName('domain-remove')
      .setDescription('Зөвшөөрсөн домэйн хасна')
      .addStringOption((option) => option.setName('domain').setDescription('Хасах домэйн').setRequired(true))),
  category: 'Moderation',

  async execute(interaction, _config, client) {
    const action = interaction.options.getSubcommand();
    const config = await getGuildConfig(client, interaction.guildId);
    const roles = Array.isArray(config.linkFilterAllowedRoleIds) ? [...config.linkFilterAllowedRoleIds] : [];
    const domains = Array.isArray(config.linkFilterAllowedDomains) ? [...config.linkFilterAllowedDomains] : [];

    if (action === 'enable' || action === 'disable') {
      const enabled = action === 'enable';
      await patchGuildConfig(client, interaction.guildId, { linkFilterEnabled: enabled });
      return InteractionHelper.universalReply(interaction, {
        content: enabled ? '✅ Link filter асаалаа.' : '✅ Link filter унтраалаа.',
        ephemeral: true,
      });
    }

    if (action === 'role-add' || action === 'role-remove') {
      const role = interaction.options.getRole('role', true);
      const exists = roles.includes(role.id);
      if (action === 'role-add' && !exists) roles.push(role.id);
      if (action === 'role-remove' && exists) roles.splice(roles.indexOf(role.id), 1);
      await patchGuildConfig(client, interaction.guildId, { linkFilterAllowedRoleIds: roles });
      const added = action === 'role-add';
      return InteractionHelper.universalReply(interaction, {
        content: added ? `✅ ${role} role-д link тавих эрх өглөө.` : `✅ ${role} role-ийн link тавих эрхийг хаслаа.`,
        ephemeral: true,
      });
    }

    if (action === 'domain-add' || action === 'domain-remove') {
      const rawDomain = interaction.options.getString('domain', true).trim();
      let domain;
      try {
        domain = new URL(/^https?:\/\//i.test(rawDomain) ? rawDomain : `https://${rawDomain}`).hostname
          .toLowerCase()
          .replace(/^www\./, '');
        if (!domain || !domain.includes('.') || domain.includes('..')) throw new Error('Invalid domain');
      } catch {
        return InteractionHelper.universalReply(interaction, {
          content: '❌ Домэйнээ `cruxnoir.xyz` гэх мэтээр оруулна уу.',
          ephemeral: true,
        });
      }

      const exists = domains.includes(domain);
      if (action === 'domain-add' && !exists) domains.push(domain);
      if (action === 'domain-remove' && exists) domains.splice(domains.indexOf(domain), 1);
      await patchGuildConfig(client, interaction.guildId, { linkFilterAllowedDomains: domains });
      return InteractionHelper.universalReply(interaction, {
        content: action === 'domain-add'
          ? `✅ \`${domain}\` домэйныг зөвшөөрлөө.`
          : `✅ \`${domain}\` домэйныг зөвшөөрөгдсөн жагсаалтаас хаслаа.`,
        ephemeral: true,
      });
    }

    return InteractionHelper.universalReply(interaction, {
      content: `**Link filter:** ${config.linkFilterEnabled ? 'Асаалттай' : 'Унтраалттай'}\n**Зөвшөөрсөн role:** ${roles.length ? roles.map((id) => `<@&${id}>`).join(', ') : 'Байхгүй'}\n**Зөвшөөрсөн домэйн:** ${domains.length ? domains.map((domain) => `\`${domain}\``).join(', ') : 'Байхгүй'}`,
      ephemeral: true,
    });
  },
};

