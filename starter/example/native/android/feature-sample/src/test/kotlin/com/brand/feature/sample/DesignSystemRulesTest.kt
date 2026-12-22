package com.brand.feature.sample

import com.lemonappdev.konsist.api.Konsist
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The Android lint floor as Konsist tests (native-build.md "Lint second"): product code may not
 * import Material or Color, and may not write a colour, dp or sp literal. The fixture proves each
 * rule still fires. Konsist reads source, so this runs as a plain unit test with no lint plugin.
 */
class DesignSystemRulesTest {
    private val rules: Map<String, Regex> = mapOf(
        "ds_material_import" to Regex("""^import androidx\.compose\.material3?\."""),
        "ds_raw_color_import" to Regex("""^import androidx\.compose\.ui\.graphics\.Color$"""),
        "ds_raw_color" to Regex("""\bColor\(\s*0x[0-9A-Fa-f]{6,8}"""),
        "ds_raw_dimension" to Regex("""\b[1-9][0-9]*(\.[0-9]+)?\.dp\b"""),
        "ds_raw_text_size" to Regex("""\b[0-9]+(\.[0-9]+)?\.sp\b"""),
    )

    private fun violations(text: String): List<Pair<String, String>> =
        text.lines().flatMap { line -> rules.filter { (_, re) -> re.containsMatchIn(line.substringBefore("//").trimEnd()) }.map { it.key to line.trim() } }

    @Test fun productCodeUsesOnlyTheSystem() {
        val found = Konsist.scopeFromModule("feature-sample").files
            .filter { it.path.contains("/src/main/") }
            .flatMap { file -> violations(file.text).map { "${file.name}: ${it.first}: ${it.second}" } }
        assertEquals("Design system violations:\n" + found.joinToString("\n"), emptyList<String>(), found)
    }

    @Test fun everyRuleFiresOnItsFixture() {
        val fixture = Konsist.scopeFromDirectory("feature-sample/lint-fixtures").files.single()
        val expected = fixture.text.lines().mapNotNull { Regex("""// (ds_[a-z_]+)$""").find(it)?.groupValues?.get(1) }.toSet()
        assertEquals("every rule has a fixture line", rules.keys, expected)
        for (line in fixture.text.lines()) {
            val want = Regex("""// (ds_[a-z_]+)$""").find(line)?.groupValues?.get(1) ?: continue
            assertTrue("$want should fire on: ${line.trim()}", violations(line).any { it.first == want })
        }
    }
}
