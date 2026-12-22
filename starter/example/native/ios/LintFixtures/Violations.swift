// Every line below must trigger the rule named in its comment. verify-mac.sh fails if any
// rule does not fire, so a rule that silently stops matching is caught.
import SwiftUI

struct Violations: View {
    var body: some View {
        VStack {
            Text("a").foregroundStyle(Color(red: 0.1, green: 0.2, blue: 0.3)) // ds_raw_color
            Text("b").foregroundColor(.blue) // ds_system_color
            Text("c").padding(12) // ds_raw_padding
            Text("d").font(.system(size: 17)) // ds_fixed_font
            Text("e").clipShape(RoundedRectangle(cornerRadius: 8)) // ds_raw_radius
        }
    }
}
