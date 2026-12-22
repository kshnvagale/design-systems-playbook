// Nothing here may trigger a rule: the same intents written with the system.
import SwiftUI
import DSComponents
import DSTokens

struct Clean: View {
    var body: some View {
        VStack(spacing: DSTokens.spaceGapMd) {
            Text("a").foregroundStyle(.dsTextDefault)
            Text("c").padding(DSTokens.spaceInsetMd)
            Text("d").font(.dsBodyMd)
            Text("e").clipShape(RoundedRectangle(cornerRadius: DSTokens.radiusControl))
            Button("Pay now") {}
                .buttonStyle(.ds(.primary))
        }
    }
}
