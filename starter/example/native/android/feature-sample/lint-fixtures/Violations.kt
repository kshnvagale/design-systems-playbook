// Not compiled. Each line must break the rule named in its comment; DesignSystemRulesTest
// fails if a rule stops catching its line.
package com.brand.feature.sample.fixtures

import androidx.compose.material3.Button // ds_material_import
import androidx.compose.ui.graphics.Color // ds_raw_color_import

val brandBlue = Color(0xFF1F5FE0) // ds_raw_color
val gap = Modifier.padding(12.dp) // ds_raw_dimension
val label = TextStyle(fontSize = 17.sp) // ds_raw_text_size
