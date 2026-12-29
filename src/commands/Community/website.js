import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { cruxnoirConfig } from '../../config/fragmn.js';

const WEBSITE_URL = 'https://cruxnoir.xyz';

function buildWebsiteEmbed() {
  return new EmbedBuilder()
    .setColor(cruxnoirConfig.accentColor)
    .setTitle('🌐 CRUXNOIR')
    .setDescription(`CRUXNOIR-ийн албан ёсны вэбсайт\n${WEBSITE_URL}`)
    .setFooter({ text: 'CruxNoir' })
    .setTimestamp();
}

function buildWebsiteComponents() {
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel('Вэбсайт нээх')
      .setStyle(ButtonStyle.Link)
      .setURL(WEBSITE_URL),
  )];
}

export default {
  data: new SlashCommandBuilder()
    .setName('website')
    .setDescription('CruxNoir community-ийн танилцуулга'),

  async prefixExecute(interaction) {
    return interaction.reply({
      embeds: [buildWebsiteEmbed()],
      components: buildWebsiteComponents(),
      allowedMentions: { parse: [] },
    });
  },

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: 'Энэ командыг CruxNoir Discord серверт ашиглана уу.',
        ephemeral: true,
      });
    }

    return interaction.reply({
      embeds: [buildWebsiteEmbed()],
      components: buildWebsiteComponents(),
      allowedMentions: { parse: [] },
    });
  },
};

