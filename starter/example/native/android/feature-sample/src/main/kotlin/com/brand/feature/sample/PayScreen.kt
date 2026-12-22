package com.brand.feature.sample

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.brand.ds.components.DsButton
import com.brand.ds.tokens.DsDimens
import com.brand.ds.tokens.DsTheme
import com.brand.ds.tokens.DsTypography

/** A product screen written only with the system: what the Konsist rules allow. */
@Composable
fun PayScreen(onPay: () -> Unit) {
    Column(Modifier.background(DsTheme.colors.backgroundCanvas).padding(DsDimens.spaceInsetLg)) {
        BasicText("Send money", style = DsTypography.titleMd.copy(color = DsTheme.colors.textDefault))
        Spacer(Modifier.height(DsDimens.spaceGapMd))
        DsButton(text = "Pay now", onClick = onPay)
    }
}
